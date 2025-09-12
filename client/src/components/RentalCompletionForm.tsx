import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Camera, Car, Fuel, FileText, ArrowLeft, ArrowRight, 
  Signature, CheckCircle2, Upload
} from "lucide-react";
import SignaturePad from "@/components/ui/signature-pad";

const rentalCompletionSchema = z.object({
  currentMileage: z.number().min(0, "Current mileage must be 0 or greater"),
  fuelLevel: z.number().min(0).max(8),
  color: z.string().min(1, "Vehicle color is required"),
});

type RentalCompletionData = z.infer<typeof rentalCompletionSchema>;

interface RentalCompletionFormProps {
  rentalId: number;
  customer: {
    id: number;
    fullName: string;
    email: string;
  };
  onComplete: () => void;
  onCancel: () => void;
}

const photoTypes = [
  { id: 'front_with_customer', label: 'Front With Customer', icon: '👥' },
  { id: 'front', label: 'Front', icon: '🚗' },
  { id: 'back', label: 'Back', icon: '🚙' },
  { id: 'left', label: 'Left Side', icon: '⬅️' },
  { id: 'right', label: 'Right Side', icon: '➡️' },
  { id: 'interior_mileage', label: 'Interior/Mileage', icon: '🏎️' },
  { id: 'known_damage', label: 'Known Damage', icon: '⚠️' },
];

const fuelLevels = ['Empty', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', 'Full'];

const availableColors = [
  'White', 'Black', 'Silver', 'Gray', 'Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Brown', 'Purple', 'Gold'
];

export default function RentalCompletionForm({ 
  rentalId, 
  customer, 
  onComplete, 
  onCancel 
}: RentalCompletionFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [vehiclePhotos, setVehiclePhotos] = useState<File[]>([]);
  const [signatureData, setSignatureData] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { toast } = useToast();

  const form = useForm<RentalCompletionData>({
    resolver: zodResolver(rentalCompletionSchema),
    defaultValues: {
      currentMileage: 0,
      fuelLevel: 8, // Default to full tank
      color: "",
    },
  });

  const handleVehiclePhotoChange = (index: number, file: File) => {
    const newPhotos = [...vehiclePhotos];
    newPhotos[index] = file;
    setVehiclePhotos(newPhotos);
  };

  const completeRentalMutation = useMutation({
    mutationFn: async (data: RentalCompletionData) => {
      setIsSubmitting(true);
      const formData = new FormData();
      
      // Add form fields
      formData.append('currentMileage', data.currentMileage.toString());
      formData.append('fuelLevel', data.fuelLevel.toString());
      formData.append('color', data.color);
      formData.append('customerId', customer.id.toString());
      
      // Add vehicle photos
      vehiclePhotos.forEach((photo, index) => {
        if (photo) {
          formData.append('vehiclePhotos', photo);
        }
      });
      
      // Add signature
      if (signatureData) {
        formData.append('signatureData', signatureData);
      }

      const response = await fetch(`/api/staff/rentals/${rentalId}/complete`, {
        method: 'PATCH',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to complete rental');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Rental Agreement Completed! 🎉",
        description: "The rental agreement has been generated and sent to the customer.",
      });
      onComplete();
    },
    onError: (error: Error) => {
      toast({
        title: "Completion Failed",
        description: error.message,
        variant: "destructive",
      });
      setIsSubmitting(false);
    },
  });

  const nextStep = () => {
    if (currentStep < 4) setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const onSubmit = (data: RentalCompletionData) => {
    if (!signatureData) {
      toast({
        title: "Signature Required",
        description: "Please provide customer signature to complete the rental.",
        variant: "destructive",
      });
      return;
    }
    completeRentalMutation.mutate(data);
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Card className="glass">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Car className="text-white" size={24} />
              </div>
              <CardTitle className="text-2xl">Vehicle Details</CardTitle>
              <p className="text-slate-600">Record vehicle color and current mileage</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Vehicle Color</Label>
                <select 
                  {...form.register('color')}
                  className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select vehicle color</option>
                  {availableColors.map((color) => (
                    <option key={color} value={color}>{color}</option>
                  ))}
                </select>
                {form.formState.errors.color && (
                  <p className="text-red-500 text-sm mt-1">{form.formState.errors.color.message}</p>
                )}
              </div>

              <div>
                <Label>Current Vehicle Mileage (KM)</Label>
                <Input
                  {...form.register('currentMileage', { 
                    valueAsNumber: true,
                    validate: (value) => {
                      if (!Number.isInteger(value) || value < 0) {
                        return "Please enter a valid positive whole number";
                      }
                      return true;
                    }
                  })}
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Enter current mileage (numbers only)"
                  data-testid="input-current-mileage"
                  onKeyDown={(e) => {
                    // Prevent decimal point, minus sign, and 'e' (scientific notation)
                    if (e.key === '.' || e.key === '-' || e.key === 'e' || e.key === 'E') {
                      e.preventDefault();
                    }
                  }}
                  onPaste={(e) => {
                    // Prevent pasting non-numeric content
                    const paste = e.clipboardData.getData('text');
                    if (!/^\d+$/.test(paste)) {
                      e.preventDefault();
                    }
                  }}
                />
                {form.formState.errors.currentMileage && (
                  <p className="text-red-500 text-sm mt-1">{form.formState.errors.currentMileage.message}</p>
                )}
              </div>

              <div>
                <Label className="mb-4 block">Current Fuel Level</Label>
                <div className="glass-dark rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-medium text-slate-700">E</span>
                    <span className="text-sm font-medium text-slate-700">F</span>
                  </div>
                  <Slider
                    value={[form.watch('fuelLevel') || 8]}
                    onValueChange={(value) => {
                      form.setValue('fuelLevel', value[0]);
                      form.trigger('fuelLevel');
                    }}
                    max={8}
                    step={1}
                    className="fuel-gauge"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-2">
                    {fuelLevels.map((level, index) => (
                      <span key={index}>{level}</span>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );

      case 2:
        return (
          <Card className="glass">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Camera className="text-white" size={24} />
              </div>
              <CardTitle className="text-2xl">Vehicle Photos</CardTitle>
              <p className="text-slate-600">Take photos for documentation</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {photoTypes.map((photoType, index) => (
                  <div key={photoType.id} className="glass-dark rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-slate-700">
                        {photoType.icon} {photoType.label}
                      </span>
                      {vehiclePhotos[index] && (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      )}
                    </div>
                    <div className="text-center">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleVehiclePhotoChange(index, file);
                          }
                        }}
                        className="hidden"
                        id={`photo-${index}`}
                      />
                      <Label 
                        htmlFor={`photo-${index}`} 
                        className="cursor-pointer inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                        data-testid={`button-upload-photo-${photoType.id}`}
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        {vehiclePhotos[index] ? 'Update Photo' : 'Take Photo'}
                      </Label>
                      {vehiclePhotos[index] && (
                        <p className="text-xs text-green-600 mt-2">✅ Photo uploaded</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );

      case 3:
        return (
          <Card className="glass">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <Signature className="text-white" size={24} />
              </div>
              <CardTitle className="text-2xl">Customer Signature</CardTitle>
              <p className="text-slate-600">Get customer's digital signature</p>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <Label className="mb-4 block">Customer: {customer.fullName}</Label>
                <SignaturePad
                  onSignatureChange={setSignatureData}
                  className="glass-dark rounded-xl"
                />
                <p className="text-sm text-slate-500 mt-2">
                  Ask the customer to sign using their finger or a stylus
                </p>
              </div>
            </CardContent>
          </Card>
        );

      case 4:
        return (
          <Card className="glass">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                <FileText className="text-white" size={24} />
              </div>
              <CardTitle className="text-2xl">Review & Complete</CardTitle>
              <p className="text-slate-600">Generate rental agreement</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Summary</h4>
                <p><strong>Customer:</strong> {customer.fullName}</p>
                <p><strong>Email:</strong> {customer.email}</p>
                <p><strong>Vehicle Color:</strong> {form.getValues('color')}</p>
                <p><strong>Current Mileage:</strong> {form.getValues('currentMileage')} KM</p>
                <p><strong>Fuel Level:</strong> {fuelLevels[form.watch('fuelLevel')]}</p>
                <p><strong>Photos:</strong> {vehiclePhotos.filter(Boolean).length} of {photoTypes.length} uploaded</p>
                <p><strong>Signature:</strong> {signatureData ? '✅ Signed' : '❌ Not signed'}</p>
              </div>

              <Button
                onClick={form.handleSubmit(onSubmit)}
                disabled={isSubmitting || !signatureData}
                className="w-full bg-green-600 hover:bg-green-700"
                data-testid="button-complete-rental"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Generating Agreement...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Complete Rental Agreement
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Complete Booking</h2>
          <p className="text-slate-600">Vehicle handover for {customer.fullName}</p>
        </div>
        <Button 
          variant="outline" 
          onClick={onCancel}
          data-testid="button-cancel-completion"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Requests
        </Button>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center space-x-4 mb-8">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
              currentStep >= step 
                ? 'bg-blue-600 text-white' 
                : 'bg-slate-200 text-slate-500'
            }`}>
              {step}
            </div>
            {step < 4 && (
              <div className={`w-16 h-1 ${
                currentStep > step ? 'bg-blue-600' : 'bg-slate-200'
              }`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      {renderStep()}

      {/* Navigation */}
      {currentStep < 4 && (
        <div className="flex justify-between">
          <Button 
            onClick={prevStep} 
            variant="outline"
            disabled={currentStep === 1}
          >
            <ArrowLeft className="mr-2" size={16} />
            Previous
          </Button>
          <Button onClick={nextStep} className="bg-blue-600 hover:bg-blue-700">
            Next Step 
            <ArrowRight className="ml-2" size={16} />
          </Button>
        </div>
      )}
    </div>
  );
}