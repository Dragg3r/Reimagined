import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { insertDeliverySchema, type Delivery } from "@shared/schema";
import { Truck, Plus, Trash2, MapPin, Clock, DollarSign } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";

const deliveryFormSchema = z.object({
  staffId: z.number(),
  staffName: z.string(),
  vehicleDelivered: z.string().min(1, "Vehicle is required"),
  deliveryTime: z.string().min(1, "Delivery time is required"),
  fromLocation: z.string().min(1, "From location is required"),
  toLocation: z.string().min(1, "To location is required"),
  totalKm: z.string().min(1, "Total KM is required"),
  miscExpense: z.string().min(1, "Misc expense is required"),
});

type DeliveryFormData = z.infer<typeof deliveryFormSchema>;

interface DeliverySectionProps {
  staffId: number;
  staffName: string;
}

export default function DeliverySection({ staffId, staffName }: DeliverySectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<DeliveryFormData>({
    resolver: zodResolver(deliveryFormSchema),
    defaultValues: {
      staffId,
      staffName,
      vehicleDelivered: "",
      deliveryTime: "",
      fromLocation: "",
      toLocation: "",
      totalKm: "0",
      miscExpense: "0",
    },
  });

  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: ['/api/staff/deliveries'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const createMutation = useMutation({
    mutationFn: async (data: DeliveryFormData) => {
      console.log("Submitting delivery data:", data);
      const deliveryData = {
        ...data,
        deliveryTime: new Date(data.deliveryTime),
        totalKm: parseFloat(data.totalKm),
        miscExpense: parseFloat(data.miscExpense),
      };
      console.log("Processed delivery data:", deliveryData);
      return apiRequest('POST', '/api/staff/deliveries', deliveryData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/deliveries'] });
      setShowAddForm(false);
      form.reset();
      toast({
        title: "Success",
        description: "Delivery record created successfully.",
      });
    },
    onError: (error: Error) => {
      console.error("Delivery creation error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create delivery",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (deliveryId: number) => {
      return apiRequest('DELETE', `/api/staff/deliveries/${deliveryId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/deliveries'] });
      toast({
        title: "Success",
        description: "Delivery record deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DeliveryFormData) => {
    createMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="glass rounded-xl p-4 text-center">
          <Truck className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
          <p>Loading deliveries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
            <Truck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Deliveries</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Manage delivery records</p>
          </div>
        </div>

        <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Delivery
            </Button>
          </DialogTrigger>
          <DialogContent className="stable-dialog">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Truck className="w-5 h-5 mr-2" />
                Add New Delivery
              </DialogTitle>
              <DialogDescription className="text-slate-600 dark:text-slate-400">
                Track vehicle delivery with KM and expense details
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="vehicleDelivered" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Vehicle Delivered
                  </Label>
                  <Input
                    {...form.register("vehicleDelivered")}
                    placeholder="e.g., BMW X5"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="deliveryTime" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Delivery Time
                  </Label>
                  <Input
                    {...form.register("deliveryTime")}
                    type="datetime-local"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="fromLocation" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    From Location
                  </Label>
                  <Input
                    {...form.register("fromLocation")}
                    placeholder="Starting location"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="toLocation" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    To Location
                  </Label>
                  <Input
                    {...form.register("toLocation")}
                    placeholder="Destination"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="totalKm" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Total KM
                  </Label>
                  <Input
                    {...form.register("totalKm")}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="miscExpense" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Misc Expense (RM)
                  </Label>
                  <Input
                    {...form.register("miscExpense")}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex space-x-3 pt-6 border-t border-slate-200 dark:border-slate-700">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 py-3 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-semibold"
                >
                  {createMutation.isPending ? "Adding..." : "Add Delivery"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Delivery List */}
      <div className="grid gap-4">
        {!Array.isArray(deliveries) || deliveries.length === 0 ? (
          <div className="glass rounded-xl p-8 text-center">
            <Truck className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <p className="text-slate-600 dark:text-slate-400">No delivery records yet</p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
              Add your first delivery to get started
            </p>
          </div>
        ) : (
          Array.isArray(deliveries) && deliveries.map((delivery: Delivery) => (
            <Card key={delivery.id} className="glass">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center">
                    <Truck className="w-5 h-5 mr-2 text-green-600" />
                    {delivery.vehicleDelivered}
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    onClick={() => deleteMutation.mutate(delivery.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 mr-2 text-blue-500" />
                    <div>
                      <p className="text-slate-600 dark:text-slate-400">Time</p>
                      <p className="font-medium">
                        {new Date(delivery.deliveryTime).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-2 text-orange-500" />
                    <div>
                      <p className="text-slate-600 dark:text-slate-400">Route</p>
                      <p className="font-medium text-xs">
                        {delivery.fromLocation} → {delivery.toLocation}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-slate-600 dark:text-slate-400">Distance</p>
                    <p className="font-bold text-purple-600">{delivery.totalKm} KM</p>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-slate-600 dark:text-slate-400">Expense</p>
                    <p className="font-bold text-green-600">RM {delivery.miscExpense}</p>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Added by {delivery.staffName} • {new Date(delivery.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}