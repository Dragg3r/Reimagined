import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

import BookingCalendar from "./BookingCalendar";
import { 
  Users, FileText, Eye, Ban, Key, Check, Download, 
  Search, Filter, LogOut, Calendar, Trash2, Edit, 
  Save, X, Plus, Car, Mail, Phone, MapPin, Instagram
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertDialog, AlertDialogAction, AlertDialogCancel, 
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter, 
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface StaffDashboardProps {
  onViewChange: (view: string) => void;
}

export default function StaffDashboard({ onViewChange }: StaffDashboardProps) {
  const [resetPasswordId, setResetPasswordId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [reuploadingIC, setReuploadingIC] = useState<number | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<any>(null);
  const [vehicleForm, setVehicleForm] = useState<any>({});
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ['/api/staff/customers'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const { data: rentals, isLoading: rentalsLoading } = useQuery({
    queryKey: ['/api/staff/rentals'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const { data: calendarBookings, isLoading: calendarLoading } = useQuery({
    queryKey: ['/api/staff/calendar'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const { data: fileCheckData, isLoading: fileCheckLoading, refetch: refetchFileCheck } = useQuery({
    queryKey: ['/api/staff/check-customer-files'],
    queryFn: getQueryFn({ on401: "throw" }),
    enabled: false, // Only fetch when tab is accessed
  });

  const { data: vehicles, isLoading: vehiclesLoading } = useQuery({
    queryKey: ['/api/staff/vehicles'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ customerId, status }: { customerId: number; status: string }) => {
      return apiRequest('PATCH', `/api/staff/customers/${customerId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
      toast({
        title: "Status Updated",
        description: "Customer status has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteRentalMutation = useMutation({
    mutationFn: async (rentalId: number) => {
      return apiRequest('DELETE', `/api/staff/rentals/${rentalId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/rentals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff/calendar'] });
      toast({
        title: "Rental Deleted",
        description: "Rental agreement has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ customerId, newPassword }: { customerId: number; newPassword: string }) => {
      return apiRequest('PATCH', `/api/staff/customers/${customerId}/reset-password`, { newPassword });
    },
    onSuccess: () => {
      setResetPasswordId(null);
      setNewPassword("");
      toast({
        title: "Password Reset",
        description: "Customer password has been reset successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Reset Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateCustomerMutation = useMutation({
    mutationFn: async ({ customerId, updates }: { customerId: number; updates: any }) => {
      return apiRequest('PATCH', `/api/staff/customers/${customerId}`, updates);
    },
    onSuccess: () => {
      setEditingCustomer(null);
      setEditForm({});
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
      toast({
        title: "Customer Updated",
        description: "Customer information has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const reuploadICMutation = useMutation({
    mutationFn: async ({ customerId, formData }: { customerId: number; formData: FormData }) => {
      const response = await fetch(`/api/customers/${customerId}/reupload-ic`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        throw new Error('Failed to upload IC/Passport');
      }
      return response.json();
    },
    onSuccess: () => {
      setReuploadingIC(null);
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
      queryClient.invalidateQueries({ queryKey: ['/api/staff/check-customer-files'] });
      toast({
        title: "IC/Passport Updated",
        description: "IC/Passport image has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createVehicleMutation = useMutation({
    mutationFn: async (vehicle: any) => {
      return apiRequest('POST', '/api/staff/vehicles', vehicle);
    },
    onSuccess: () => {
      setShowAddVehicle(false);
      setVehicleForm({});
      queryClient.invalidateQueries({ queryKey: ['/api/staff/vehicles'] });
      toast({
        title: "Vehicle Created",
        description: "Vehicle has been created successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Create Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: async ({ vehicleId, updates }: { vehicleId: number; updates: any }) => {
      return apiRequest('PATCH', `/api/staff/vehicles/${vehicleId}`, updates);
    },
    onSuccess: () => {
      setEditingVehicle(null);
      setVehicleForm({});
      queryClient.invalidateQueries({ queryKey: ['/api/staff/vehicles'] });
      toast({
        title: "Vehicle Updated",
        description: "Vehicle has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteVehicleMutation = useMutation({
    mutationFn: async (vehicleId: number) => {
      return apiRequest('DELETE', `/api/staff/vehicles/${vehicleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/vehicles'] });
      toast({
        title: "Vehicle Deleted",
        description: "Vehicle has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteCustomerMutation = useMutation({
    mutationFn: async (customerId: number) => {
      return apiRequest('DELETE', `/api/staff/customers/${customerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
      toast({
        title: "Customer Deleted",
        description: "Customer has been permanently deleted.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const regeneratePdfsMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', '/api/staff/regenerate-pdfs');
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/rentals'] });
      const regeneratedCount = data.results.filter((r: any) => r.status === 'regenerated').length;
      toast({
        title: "PDFs Regenerated",
        description: `Successfully regenerated ${regeneratedCount} missing PDF agreements.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Regeneration Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleStatusToggle = (customerId: number, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'blacklisted' : 'active';
    updateStatusMutation.mutate({ customerId, status: newStatus });
  };

  const handleResetPassword = (customerId: number) => {
    if (newPassword.length < 4) {
      toast({
        title: "Invalid Password",
        description: "Password must be at least 4 characters long.",
        variant: "destructive",
      });
      return;
    }
    resetPasswordMutation.mutate({ customerId, newPassword });
  };

  const handleDeleteRental = (rentalId: number) => {
    if (window.confirm("Are you sure you want to delete this rental agreement? This action cannot be undone.")) {
      deleteRentalMutation.mutate(rentalId);
    }
  };

  const handleEditCustomer = (customer: any) => {
    setEditingCustomer(customer);
    setEditForm({
      fullName: customer.fullName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      icPassportNumber: customer.icPassportNumber || '',
      socialMediaHandle: customer.socialMediaHandle || ''
    });
  };

  const handleICReupload = (customerId: number, file: File | undefined) => {
    if (!file) return;
    
    const formData = new FormData();
    formData.append('icPassport', file);
    
    reuploadICMutation.mutate({ customerId, formData });
  };

  const handleAddVehicle = () => {
    setShowAddVehicle(true);
    setVehicleForm({
      name: '',
      category: '',
      mileageLimit: 0,
      isActive: true
    });
  };

  const handleEditVehicle = (vehicle: any) => {
    setEditingVehicle(vehicle);
    setVehicleForm({
      name: vehicle.name || '',
      category: vehicle.category || '',
      mileageLimit: vehicle.mileageLimit || 0,
      isActive: vehicle.isActive !== false
    });
  };

  const handleSaveVehicle = () => {
    if (editingVehicle) {
      updateVehicleMutation.mutate({
        vehicleId: editingVehicle.id,
        updates: vehicleForm
      });
    } else {
      createVehicleMutation.mutate(vehicleForm);
    }
  };

  const handleDeleteVehicle = (vehicleId: number) => {
    if (window.confirm("Are you sure you want to delete this vehicle? This action cannot be undone.")) {
      deleteVehicleMutation.mutate(vehicleId);
    }
  };

  const handleUpdateCustomer = () => {
    if (!editingCustomer) return;
    updateCustomerMutation.mutate({ 
      customerId: editingCustomer.id, 
      updates: editForm 
    });
  };

  const handleDeleteCustomer = (customerId: number) => {
    if (window.confirm("Are you sure you want to delete this customer? This will also delete all their rental agreements and cannot be undone.")) {
      deleteCustomerMutation.mutate(customerId);
    }
  };



  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'active':
        return 'default';
      case 'blacklisted':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  if (customersLoading || rentalsLoading || calendarLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <Tabs defaultValue="customers" className="w-full">
        <TabsList className="glass-card mb-6">
          <TabsTrigger value="customers" className="data-[state=active]:bg-white/80 dark:data-[state=active]:bg-slate-800/80">
            <Users className="mr-2" size={16} />
            Customers
          </TabsTrigger>
          <TabsTrigger value="rentals" className="data-[state=active]:bg-white/80 dark:data-[state=active]:bg-slate-800/80">
            <FileText className="mr-2" size={16} />
            Rentals
          </TabsTrigger>
          <TabsTrigger value="calendar" className="data-[state=active]:bg-white/80 dark:data-[state=active]:bg-slate-800/80">
            <Calendar className="mr-2" size={16} />
            Booking Calendar
          </TabsTrigger>
          <TabsTrigger value="vehicles" className="data-[state=active]:bg-white/80 dark:data-[state=active]:bg-slate-800/80">
            <Car className="mr-2" size={16} />
            Vehicles
          </TabsTrigger>
          <TabsTrigger value="files" className="data-[state=active]:bg-white/80 dark:data-[state=active]:bg-slate-800/80">
            <Search className="mr-2" size={16} />
            File Check
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customers">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Customer Database */}
            <div className="flex-1">
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center">
                    <Users className="mr-2" size={24} />
                    Customer Database
                  </h3>
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm" className="glass-button">
                      <Search size={16} />
                    </Button>
                    <Button variant="outline" size="sm" className="glass-button">
                      <Filter size={16} />
                    </Button>
                  </div>
                </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Customer</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Status</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers?.map((customer: any) => (
                    <tr key={customer.id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{customer.fullName}</p>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{customer.email}</p>
                          {!customer.icPassportUrl && (
                            <p className="text-xs text-red-600 dark:text-red-400">⚠️ Missing IC/Passport URL</p>
                          )}
                          {customer.icPassportUrl && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">IC: {customer.icPassportUrl.split('/').pop()}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <Badge variant={getStatusBadgeVariant(customer.status)}>
                          {customer.status === 'active' ? 'Active' : 'Blacklisted'}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="p-2"
                            onClick={async () => {
                              if (customer.icPassportUrl) {
                                console.log('Attempting to view IC for customer:', customer.id);
                                console.log('IC URL:', customer.icPassportUrl);
                                
                                try {
                                  // First check if the file exists using our check endpoint
                                  const filename = customer.icPassportUrl.split('/').pop();
                                  console.log('Checking file existence for:', filename);
                                  
                                  const checkResponse = await fetch(`/api/check-file/${filename}`);
                                  const checkData = await checkResponse.json();
                                  console.log('File check result:', checkData);
                                  
                                  if (checkData.exists) {
                                    console.log('File exists, opening in new tab');
                                    window.open(customer.icPassportUrl, '_blank');
                                  } else {
                                    console.log('File does not exist');
                                    toast({
                                      title: "File Not Found",
                                      description: `IC/Passport file is missing from server. Customer: ${customer.fullName}`,
                                      variant: "destructive",
                                    });
                                  }
                                } catch (error) {
                                  console.error('Error checking file:', error);
                                  toast({
                                    title: "Error",
                                    description: "Failed to check IC/Passport file availability",
                                    variant: "destructive",
                                  });
                                }
                              } else {
                                toast({
                                  title: "Error",
                                  description: "IC/Passport image not available",
                                  variant: "destructive",
                                });
                              }
                            }}
                            title="View IC"
                            disabled={!customer.icPassportUrl}
                          >
                            <Eye size={16} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className={`p-2 ${customer.status === 'active' ? 'text-red-600 hover:text-red-700' : 'text-green-600 hover:text-green-700'}`}
                            onClick={() => handleStatusToggle(customer.id, customer.status)}
                            title={customer.status === 'active' ? 'Blacklist' : 'Un-blacklist'}
                            disabled={updateStatusMutation.isPending}
                          >
                            {customer.status === 'active' ? <Ban size={16} /> : <Check size={16} />}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="p-2 text-orange-600 hover:text-orange-700"
                            onClick={() => setResetPasswordId(customer.id)}
                            title="Reset Password"
                          >
                            <Key size={16} />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="p-2 text-blue-600 hover:text-blue-700"
                            onClick={() => handleEditCustomer(customer)}
                            title="Edit Customer"
                          >
                            <Edit size={16} />
                          </Button>
                          <label
                            htmlFor={`ic-upload-${customer.id}`}
                            className="cursor-pointer"
                          >
                            <Button
                              size="sm"
                              variant="outline"
                              className="p-2 text-purple-600 hover:text-purple-700"
                              title="Reupload IC/Passport"
                              disabled={reuploadICMutation.isPending}
                              asChild
                            >
                              <span>
                                <Plus size={16} />
                              </span>
                            </Button>
                          </label>
                          <input
                            id={`ic-upload-${customer.id}`}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleICReupload(customer.id, e.target.files?.[0])}
                          />
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="p-2 text-red-600 hover:text-red-700"
                                title="Delete Customer"
                              >
                                <Trash2 size={16} />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Customer</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete {customer.fullName}? This will also delete all their rental agreements and cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteCustomer(customer.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Rental Agreements */}
        <div className="lg:w-96">
          <div className="glass-card p-6">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center">
              <FileText className="mr-2" size={24} />
              Rental Agreements
            </h3>

            <div className="space-y-4">
              {rentals?.slice(0, 10).map((rental: any) => (
                <div key={rental.id} className="glass-dark rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {rental.agreementPdfUrl ? rental.agreementPdfUrl.split('/').pop() : `Rental-${rental.id}.pdf`}
                      </p>
                      <p className="text-sm text-slate-600">
                        {new Date(rental.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-blue-600 hover:text-blue-700"
                        title="View"
                        onClick={() => {
                          if (rental.agreementPdfUrl) {
                            window.open(rental.agreementPdfUrl, '_blank');
                          }
                        }}
                      >
                        <Eye size={16} />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-green-600 hover:text-green-700"
                        title="Download"
                        onClick={() => {
                          if (rental.agreementPdfUrl) {
                            window.open(`/api/rentals/${rental.id}/download-agreement`, '_blank');
                          }
                        }}
                      >
                        <Download size={16} />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-red-600 hover:text-red-700"
                        title="Delete Agreement"
                        onClick={() => handleDeleteRental(rental.id)}
                        disabled={deleteRentalMutation.isPending}
                      >
                        <Ban size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Reset Password Modal */}
      {resetPasswordId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass rounded-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4">Reset Customer Password</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">Enter the new IC/Passport number for this customer:</p>
            
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New IC/Passport number"
              className="input-glass mb-6"
            />

            <div className="flex space-x-4">
              <Button
                variant="outline"
                onClick={() => {
                  setResetPasswordId(null);
                  setNewPassword("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => handleResetPassword(resetPasswordId)}
                disabled={resetPasswordMutation.isPending}
                className="flex-1 btn-gradient"
              >
                {resetPasswordMutation.isPending ? 'Resetting...' : 'Reset Password'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </TabsContent>

    {/* Rentals Tab */}
    <TabsContent value="rentals">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center">
            <FileText className="mr-2" size={24} />
            All Rental Agreements
          </h3>
          <Button
            onClick={() => regeneratePdfsMutation.mutate()}
            disabled={regeneratePdfsMutation.isPending}
            className="btn-gradient"
          >
            {regeneratePdfsMutation.isPending ? 'Regenerating...' : 'Regenerate Missing PDFs'}
          </Button>
        </div>
        
        <div className="space-y-4">
          {rentals?.map((rental: any) => (
            <div key={rental.id} className="glass p-4 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {rental.agreementPdfUrl ? rental.agreementPdfUrl.split('/').pop() : `Rental-${rental.id}.pdf`}
                  </p>
                  <div className="flex gap-4 text-sm text-slate-600 dark:text-slate-400 mt-1">
                    <span>Customer ID: {rental.customerId}</span>
                    <span>Vehicle: {rental.vehicle}</span>
                    <span>{new Date(rental.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-2 glass-button"
                    title="View"
                    onClick={() => {
                      if (rental.agreementPdfUrl) {
                        window.open(rental.agreementPdfUrl, '_blank');
                      }
                    }}
                  >
                    <Eye size={16} />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-2 glass-button"
                    title="Download"
                    onClick={() => {
                      if (rental.agreementPdfUrl) {
                        window.open(`/api/rentals/${rental.id}/download-agreement`, '_blank');
                      }
                    }}
                  >
                    <Download size={16} />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-red-600 hover:text-red-700"
                        title="Delete Rental"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Rental Agreement</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete this rental agreement? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteRental(rental.id)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </TabsContent>

    {/* Booking Calendar Tab */}
    <TabsContent value="calendar">
      <BookingCalendar bookings={calendarBookings || []} />
    </TabsContent>

    {/* Vehicle Management Tab */}
    <TabsContent value="vehicles">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center">
            <Car className="mr-2" size={24} />
            Vehicle Management
          </h3>
          <Button
            onClick={handleAddVehicle}
            className="btn-gradient"
          >
            <Plus className="mr-2" size={16} />
            Add Vehicle
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="text-left p-3 font-semibold text-slate-700 dark:text-slate-300">Vehicle Name</th>
                <th className="text-left p-3 font-semibold text-slate-700 dark:text-slate-300">Category</th>
                <th className="text-left p-3 font-semibold text-slate-700 dark:text-slate-300">Mileage Limit</th>
                <th className="text-left p-3 font-semibold text-slate-700 dark:text-slate-300">Status</th>
                <th className="text-left p-3 font-semibold text-slate-700 dark:text-slate-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehicles?.map((vehicle: any) => (
                <tr key={vehicle.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="p-3">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{vehicle.name}</span>
                  </td>
                  <td className="p-3">
                    <span className="text-slate-600 dark:text-slate-400">{vehicle.category}</span>
                  </td>
                  <td className="p-3">
                    <span className="text-slate-600 dark:text-slate-400">{vehicle.mileageLimit} km</span>
                  </td>
                  <td className="p-3">
                    <Badge variant={vehicle.isActive ? "default" : "destructive"}>
                      {vehicle.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-blue-600 hover:text-blue-700"
                        onClick={() => handleEditVehicle(vehicle)}
                        title="Edit Vehicle"
                      >
                        <Edit size={16} />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="p-2 text-red-600 hover:text-red-700"
                        onClick={() => handleDeleteVehicle(vehicle.id)}
                        title="Delete Vehicle"
                        disabled={deleteVehicleMutation.isPending}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {vehicles?.length === 0 && (
          <div className="text-center py-12">
            <Car className="mx-auto mb-4 text-slate-400" size={48} />
            <p className="text-slate-600 dark:text-slate-400">No vehicles added yet. Click "Add Vehicle" to get started.</p>
          </div>
        )}
      </div>
    </TabsContent>

    {/* File Check Tab */}
    <TabsContent value="files">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center">
            <Search className="mr-2" size={24} />
            Customer File Integrity Check
          </h3>
          <Button
            onClick={() => refetchFileCheck()}
            disabled={fileCheckLoading}
            className="btn-gradient"
          >
            {fileCheckLoading ? 'Checking...' : 'Check Files'}
          </Button>
        </div>
        
        {fileCheckData && (
          <div className="space-y-4">
            <div className="flex gap-4 text-sm">
              <div className="glass p-3 rounded-lg">
                <span className="font-semibold">Total Customers: </span>
                <span className="text-blue-600 dark:text-blue-400">{fileCheckData.totalCustomers}</span>
              </div>
              <div className="glass p-3 rounded-lg">
                <span className="font-semibold">With Issues: </span>
                <span className="text-red-600 dark:text-red-400">{fileCheckData.customersWithIssues}</span>
              </div>
            </div>
            
            {fileCheckData.issues?.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-800 dark:text-slate-100">Issues Found:</h4>
                {fileCheckData.issues.map((issue: any, index: number) => (
                  <div key={index} className="glass p-4 rounded-lg border-l-4 border-red-500">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {issue.customerName} (ID: {issue.customerId})
                        </p>
                        <ul className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                          {issue.issues.map((problemText: string, issueIndex: number) => (
                            <li key={issueIndex} className="flex items-center">
                              <span className="text-red-500 mr-1">•</span>
                              {problemText}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {fileCheckData.issues?.length === 0 && (
              <div className="glass p-6 rounded-lg text-center">
                <Check className="mx-auto mb-2 text-green-500" size={24} />
                <p className="text-slate-600 dark:text-slate-400">All customer files are in good condition!</p>
              </div>
            )}
          </div>
        )}
        
        {!fileCheckData && !fileCheckLoading && (
          <div className="text-center py-12">
            <Search className="mx-auto mb-4 text-slate-400" size={48} />
            <p className="text-slate-600 dark:text-slate-400">Click "Check Files" to scan for missing customer files</p>
          </div>
        )}
      </div>
    </TabsContent>
  </Tabs>

  {/* Vehicle Form Modal */}
  {(showAddVehicle || editingVehicle) && (
    <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass rounded-2xl p-8 max-w-md w-full mx-4">
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6">
          {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
        </h3>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="vehicleName" className="text-slate-700 dark:text-slate-300">Vehicle Name</Label>
            <Input
              id="vehicleName"
              value={vehicleForm.name || ''}
              onChange={(e) => setVehicleForm({...vehicleForm, name: e.target.value})}
              placeholder="e.g., Toyota Camry"
              className="input-glass"
            />
          </div>
          
          <div>
            <Label htmlFor="category" className="text-slate-700 dark:text-slate-300">Category</Label>
            <Input
              id="category"
              value={vehicleForm.category || ''}
              onChange={(e) => setVehicleForm({...vehicleForm, category: e.target.value})}
              placeholder="e.g., Sedan, SUV, Luxury"
              className="input-glass"
            />
          </div>
          
          <div>
            <Label htmlFor="mileageLimit" className="text-slate-700 dark:text-slate-300">Mileage Limit (km)</Label>
            <Input
              id="mileageLimit"
              type="number"
              value={vehicleForm.mileageLimit || ''}
              onChange={(e) => setVehicleForm({...vehicleForm, mileageLimit: parseInt(e.target.value) || 0})}
              placeholder="e.g., 200"
              className="input-glass"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={vehicleForm.isActive !== false}
              onChange={(e) => setVehicleForm({...vehicleForm, isActive: e.target.checked})}
              className="rounded"
            />
            <Label htmlFor="isActive" className="text-slate-700 dark:text-slate-300">Active</Label>
          </div>
        </div>

        <div className="flex space-x-4 mt-8">
          <Button
            variant="outline"
            onClick={() => {
              setShowAddVehicle(false);
              setEditingVehicle(null);
              setVehicleForm({});
            }}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveVehicle}
            disabled={createVehicleMutation.isPending || updateVehicleMutation.isPending}
            className="flex-1 btn-gradient"
          >
            {createVehicleMutation.isPending || updateVehicleMutation.isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  )}

  {/* Customer Edit Dialog */}
  <Dialog open={!!editingCustomer} onOpenChange={() => setEditingCustomer(null)}>
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Edit Customer Information</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              value={editForm.fullName || ''}
              onChange={(e) => setEditForm({...editForm, fullName: e.target.value})}
              placeholder="Enter full name"
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={editForm.email || ''}
              onChange={(e) => setEditForm({...editForm, email: e.target.value})}
              placeholder="Enter email"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              value={editForm.phone || ''}
              onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
              placeholder="Enter phone number"
            />
          </div>
          <div>
            <Label htmlFor="icPassportNumber">IC/Passport Number</Label>
            <Input
              id="icPassportNumber"
              value={editForm.icPassportNumber || ''}
              onChange={(e) => setEditForm({...editForm, icPassportNumber: e.target.value})}
              placeholder="Enter IC/Passport number"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            value={editForm.address || ''}
            onChange={(e) => setEditForm({...editForm, address: e.target.value})}
            placeholder="Enter address"
            rows={3}
          />
        </div>
        <div>
          <Label htmlFor="socialMediaHandle">Social Media Handle</Label>
          <Input
            id="socialMediaHandle"
            value={editForm.socialMediaHandle || ''}
            onChange={(e) => setEditForm({...editForm, socialMediaHandle: e.target.value})}
            placeholder="Instagram or Facebook handle"
          />
        </div>
        <div className="flex justify-end space-x-2 pt-4">
          <Button 
            variant="outline" 
            onClick={() => setEditingCustomer(null)}
            disabled={updateCustomerMutation.isPending}
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          <Button 
            onClick={handleUpdateCustomer}
            disabled={updateCustomerMutation.isPending}
          >
            <Save className="w-4 h-4 mr-2" />
            {updateCustomerMutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>

  <div className="mt-8 text-center">
    <Button
      onClick={() => onViewChange('role-selection')}
      className="bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white px-8 py-3"
    >
      <LogOut className="mr-2" size={16} />
      Logout
    </Button>
  </div>
</div>
);
}
