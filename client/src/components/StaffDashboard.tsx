import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

import BookingCalendar from "./BookingCalendar";
import DeliverySection from "./DeliverySection";
import InvoiceGenerator from "./InvoiceGenerator";
import ImageCropper from "./ImageCropper";
import { 
  Users, FileText, LogOut, Calendar, 
  Truck, Receipt, Download, Car, Badge, Phone, Mail, MapPin, Eye, Ban, Plus, Edit, Trash2, Shield, Clock, ArrowLeft, Home, XCircle, CheckCircle2, AlertCircle, ClipboardList
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Customer, Rental } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import RentalCompletionForm from "@/components/RentalCompletionForm";

interface StaffDashboardProps {
  onViewChange: (view: string) => void;
}

// Component to check and display document status for customers
function DocumentStatusChecker({ customerId }: { customerId: number }) {
  const { data: fileStatus, isLoading } = useQuery({
    queryKey: [`/api/customers/${customerId}/check-files`],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  if (isLoading) {
    return <div className="text-xs text-slate-500">Checking files...</div>;
  }

  if (!fileStatus) {
    return <div className="text-xs text-red-500">❌ Could not check file status</div>;
  }

  const statusItems = [
    { name: 'IC/Passport', status: fileStatus.icPassport, icon: Badge },
    { name: 'License', status: fileStatus.driversLicense, icon: Car },
    { name: 'Bill', status: fileStatus.utilityBill, icon: FileText }
  ];

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="text-slate-600">Files:</span>
      {statusItems.map(({ name, status, icon: Icon }) => (
        <div key={name} className="flex items-center gap-1">
          <Icon className="w-3 h-3" />
          {status.exists ? (
            <CheckCircle2 className="w-3 h-3 text-green-500" />
          ) : (
            <AlertCircle className="w-3 h-3 text-red-500" />
          )}
          <span className={status.exists ? 'text-green-600' : 'text-red-600'}>
            {name}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function StaffDashboard({ onViewChange }: StaffDashboardProps) {
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const [reuploadCustomer, setReuploadCustomer] = useState<Customer | null>(null);
  const [showReuploadModal, setShowReuploadModal] = useState(false);
  const { toast } = useToast();
  const { staff } = useAuth();
  const queryClient = useQueryClient();

  // Helper function to create staff logs
  const createStaffLog = async (action: string, targetType: string, targetId?: number, details?: any) => {
    try {
      await apiRequest('POST', '/api/staff/logs', {
        staffId: staff?.id || 0,
        staffUsername: staff?.username || 'Unknown',
        action,
        targetType,
        targetId,
        details: details || {}
      });
    } catch (error) {
      console.error('Failed to create staff log:', error);
    }
  };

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

  const { data: vehicles, isLoading: vehiclesLoading } = useQuery({
    queryKey: ['/api/staff/vehicles'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ customerId, status }: { customerId: number; status: string }) => {
      return apiRequest('PATCH', `/api/staff/customers/${customerId}/status`, { 
        status, 
        staffId: staff?.id,
        staffUsername: staff?.username 
      });
    },
    onSuccess: async (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
      await createStaffLog('customer_status_updated', 'customer', variables.customerId, { newStatus: variables.status });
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

  const reuploadDocumentsMutation = useMutation({
    mutationFn: async ({ customerId, formData }: { customerId: number; formData: FormData }) => {
      const response = await fetch(`/api/staff/customers/${customerId}/reupload-documents`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to re-upload documents');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Documents Re-uploaded",
        description: `Successfully re-uploaded: ${data.updatedDocuments.join(', ')}`,
      });
      setShowReuploadModal(false);
      setReuploadCustomer(null);
      queryClient.invalidateQueries({ queryKey: ['/api/staff/customers'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Re-upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadRentalsPDF = async () => {
    try {
      const response = await fetch(`/api/staff/rentals/download?filter=${selectedFilter}`);
      const data = await response.json();
      
      toast({
        title: "Download Complete",
        description: `Downloaded ${data.count} rental records`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download rental records",
        variant: "destructive",
      });
    }
  };

  const regenerateAgreementMutation = useMutation({
    mutationFn: async (rentalId: number) => {
      const response = await apiRequest('POST', `/api/staff/rentals/${rentalId}/regenerate-agreement`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Agreement Regenerated",
        description: "Rental agreement has been regenerated and emailed successfully.",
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

  const handleRegenerateAgreement = (rentalId: number) => {
    if (confirm('This will regenerate and resend the rental agreement email. Continue?')) {
      regenerateAgreementMutation.mutate(rentalId);
    }
  };

  if (!staff) {
    return <div>Unauthorized</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Mobile-First Header */}
      <div className="glass fixed top-0 left-0 right-0 z-40 px-4 py-3 border-b border-white/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800">Staff Dashboard</h1>
              <p className="text-sm text-slate-600">Welcome, {staff.username}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              onClick={() => onViewChange('role-selection')}
              variant="ghost"
              size="sm"
              className="bg-black text-white hover:bg-gray-800 p-2 rounded-lg"
              title="Home"
            >
              <Home className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => onViewChange('staff-login')}
              variant="ghost"
              size="sm"
              className="bg-black text-white hover:bg-gray-800 p-2 rounded-lg"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => onViewChange('role-selection')}
              variant="ghost"
              size="sm"
              className="bg-black text-white hover:bg-red-700 p-2 rounded-lg"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-20 px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          <Tabs defaultValue="customers" className="space-y-6">
            {/* Mobile-Optimized Tab List */}
            <TabsList className="glass grid grid-cols-7 h-auto p-1 gap-1">
              <TabsTrigger 
                value="customers" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Users className="w-4 h-4 mb-1" />
                Customers
              </TabsTrigger>
              <TabsTrigger 
                value="booking-requests" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <ClipboardList className="w-4 h-4 mb-1" />
                Requests
              </TabsTrigger>
              <TabsTrigger 
                value="rentals" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <FileText className="w-4 h-4 mb-1" />
                Rentals
              </TabsTrigger>
              <TabsTrigger 
                value="calendar" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Calendar className="w-4 h-4 mb-1" />
                Calendar
              </TabsTrigger>
              <TabsTrigger 
                value="deliveries" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Truck className="w-4 h-4 mb-1" />
                Delivery
              </TabsTrigger>
              <TabsTrigger 
                value="invoices" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Receipt className="w-4 h-4 mb-1" />
                Invoice
              </TabsTrigger>
              <TabsTrigger 
                value="vehicles" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Car className="w-4 h-4 mb-1" />
                Vehicles
              </TabsTrigger>
            </TabsList>

            {/* Customers Tab */}
            <TabsContent value="customers" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">Customer Database</h2>
              </div>

              <div className="grid gap-4">
                {customersLoading ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <Users className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
                    <p>Loading customers...</p>
                  </div>
                ) : !customers || (customers as Customer[]).length === 0 ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                    <p className="text-slate-600">No customers found</p>
                  </div>
                ) : (
                  (customers as Customer[]).map((customer: Customer) => (
                    <Card key={customer.id} className="glass hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center">
                            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-full flex items-center justify-center mr-3">
                              <span className="text-white font-bold text-sm">
                                {customer.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </span>
                            </div>
                            <div>
                              <p className="text-slate-800">{customer.fullName}</p>
                              <p className="text-sm text-slate-500 font-normal">
                                ID: {customer.id}
                              </p>
                            </div>
                          </CardTitle>
                          <div className="flex items-center space-x-2">
                            {customer.status === 'active' ? (
                              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                            ) : (
                              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateStatusMutation.mutate({
                                customerId: customer.id,
                                status: customer.status === 'active' ? 'blacklisted' : 'active'
                              })}
                              className={customer.status === 'active' ? 'text-red-500 hover:bg-red-50' : 'text-green-500 hover:bg-green-50'}
                            >
                              {customer.status === 'active' ? <Ban className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                          <div className="flex items-center">
                            <Mail className="w-4 h-4 mr-2 text-blue-500" />
                            <div>
                              <p className="text-slate-600">Email</p>
                              <p className="font-medium truncate">{customer.email}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            <Phone className="w-4 h-4 mr-2 text-green-500" />
                            <div>
                              <p className="text-slate-600">Phone</p>
                              <p className="font-medium">{customer.phone}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-orange-500" />
                            <div>
                              <p className="text-slate-600">Status</p>
                              <p className={`font-medium ${customer.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                                {customer.status}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        {/* Document viewing section */}
                        <div className="mt-4 pt-3 border-t border-slate-200">
                          <p className="text-sm font-medium text-slate-700 mb-2">Customer Documents</p>
                          <DocumentStatusChecker customerId={customer.id} />
                          <div className="flex flex-wrap gap-2 mt-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                if (customer.icPassportUrl) {
                                  // Check file status first
                                  try {
                                    const response = await fetch(`/api/customers/${customer.id}/check-files`);
                                    const fileStatus = await response.json();
                                    
                                    if (fileStatus.icPassport.exists) {
                                      window.open(customer.icPassportUrl, '_blank');
                                    } else {
                                      toast({
                                        title: "File Missing",
                                        description: "IC/Passport file does not exist on server. File needs to be re-uploaded.",
                                        variant: "destructive",
                                      });
                                    }
                                  } catch (error) {
                                    console.error('File check error:', error);
                                    toast({
                                      title: "Check Failed",
                                      description: "Could not verify file status. Please try again.",
                                      variant: "destructive",
                                    });
                                  }
                                } else {
                                  toast({
                                    title: "No Document",
                                    description: "IC/Passport URL not found in database",
                                    variant: "destructive",
                                  });
                                }
                              }}
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Badge className="w-4 h-4 mr-1" />
                              View IC/Passport
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                if (customer.utilityBillUrl) {
                                  try {
                                    const response = await fetch(`/api/customers/${customer.id}/check-files`);
                                    const fileStatus = await response.json();
                                    
                                    if (fileStatus.utilityBill.exists) {
                                      window.open(customer.utilityBillUrl, '_blank');
                                    } else {
                                      toast({
                                        title: "File Missing",
                                        description: "Utility bill file does not exist on server. File needs to be re-uploaded.",
                                        variant: "destructive",
                                      });
                                    }
                                  } catch (error) {
                                    console.error('File check error:', error);
                                    toast({
                                      title: "Check Failed",
                                      description: "Could not verify file status. Please try again.",
                                      variant: "destructive",
                                    });
                                  }
                                } else {
                                  toast({
                                    title: "No Document",
                                    description: "Utility bill document not found",
                                    variant: "destructive",
                                  });
                                }
                              }}
                              className="text-green-600 hover:text-green-700 hover:bg-green-50"
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              View Bill
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                if (customer.driversLicenseUrl) {
                                  try {
                                    const response = await fetch(`/api/customers/${customer.id}/check-files`);
                                    const fileStatus = await response.json();
                                    
                                    if (fileStatus.driversLicense.exists) {
                                      window.open(customer.driversLicenseUrl, '_blank');
                                    } else {
                                      toast({
                                        title: "File Missing",
                                        description: "Driver's license file does not exist on server. File needs to be re-uploaded.",
                                        variant: "destructive",
                                      });
                                    }
                                  } catch (error) {
                                    console.error('File check error:', error);
                                    toast({
                                      title: "Check Failed",
                                      description: "Could not verify file status. Please try again.",
                                      variant: "destructive",
                                    });
                                  }
                                } else {
                                  toast({
                                    title: "No Document",
                                    description: "Driver's license document not found",
                                    variant: "destructive",
                                  });
                                }
                              }}
                              className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                            >
                              <Badge className="w-4 h-4 mr-1" />
                              View License
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                // Show customer information in a modal or expandable section
                                toast({
                                  title: "Customer Information",
                                  description: `IC/Passport: ${customer.icPassportNumber || 'N/A'} | Address: ${customer.address} | Social Media: ${customer.socialMediaHandle || 'N/A'}`,
                                });
                              }}
                              className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View Info
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReuploadCustomer(customer);
                                setShowReuploadModal(true);
                              }}
                              className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Re-upload
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Booking Requests Tab */}
            <TabsContent value="booking-requests" className="space-y-4">
              <BookingRequestManagement />
            </TabsContent>

            {/* Rentals Tab */}
            <TabsContent value="rentals" className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0">
                <h2 className="text-xl font-bold text-slate-800">Rental Agreements</h2>
                <div className="flex items-center space-x-2">
                  <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                    <SelectTrigger className="w-full sm:w-40 glass-input">
                      <SelectValue placeholder="Filter..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Time</SelectItem>
                      <SelectItem value="3days">Past 3 Days</SelectItem>
                      <SelectItem value="7days">Past 7 Days</SelectItem>
                      <SelectItem value="30days">Past 30 Days</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={downloadRentalsPDF}
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 w-full sm:w-auto"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    PDF
                  </Button>
                </div>
              </div>

              <div className="grid gap-4">
                {rentalsLoading ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
                    <p>Loading rentals...</p>
                  </div>
                ) : !rentals || (rentals as Rental[]).length === 0 ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                    <p className="text-slate-600">No rental agreements found</p>
                  </div>
                ) : (
                  (rentals as Rental[]).map((rental: Rental) => (
                    <Card key={rental.id} className="glass hover:shadow-lg transition-all duration-300">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center">
                            <Car className="w-5 h-5 mr-2 text-blue-600" />
                            {rental.vehicle} ({rental.color})
                          </CardTitle>
                          <div className="text-right">
                            <p className="font-bold text-lg text-green-600">
                              RM {parseFloat(rental.grandTotal).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                          <div>
                            <p className="text-slate-600">Duration</p>
                            <p className="font-bold text-blue-600">{rental.totalDays} days</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600">Start Date</p>
                            <p className="font-medium">{new Date(rental.startDate).toLocaleDateString()}</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600">End Date</p>
                            <p className="font-medium">{new Date(rental.endDate).toLocaleDateString()}</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600">Status</p>
                            <p className={`font-medium ${
                              rental.status === 'completed' ? 'text-green-600' : 
                              rental.status === 'cancelled' ? 'text-red-600' : 
                              'text-yellow-600'
                            }`}>
                              {rental.status}
                            </p>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-3 border-t border-slate-200">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-3 sm:space-y-0">
                            <p className="text-sm sm:text-xs text-slate-500">
                              Customer ID: {rental.customerId} • Created: {new Date(rental.createdAt).toLocaleDateString()}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    if (rental.agreementPdfUrl) {
                                      // Try direct download first
                                      window.open(rental.agreementPdfUrl, '_blank');
                                    } else {
                                      // Generate PDF if not available
                                      window.open(`/api/rentals/${rental.id}/download-agreement`, '_blank');
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "Download Error",
                                      description: "Failed to download PDF agreement",
                                      variant: "destructive",
                                    });
                                  }
                                }}
                                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <Download className="w-4 h-4 mr-1" />
                                PDF
                              </Button>
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    const response = await fetch(`/api/rentals/${rental.id}/send-email`, {
                                      method: 'POST',
                                    });
                                    const result = await response.json();
                                    
                                    if (result.success) {
                                      toast({
                                        title: "Email Sent!",
                                        description: `Agreement sent to ${result.recipient}`,
                                      });
                                    } else {
                                      toast({
                                        title: "Email Failed",
                                        description: result.message || "Failed to send email",
                                        variant: "destructive",
                                      });
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "Email Error",
                                      description: "Failed to send email agreement",
                                      variant: "destructive",
                                    });
                                  }
                                }}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <Mail className="w-4 h-4 mr-1" />
                                Email
                              </Button>
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  try {
                                    const response = await fetch(`/api/rentals/${rental.id}/send-whatsapp`, {
                                      method: 'POST',
                                    });
                                    const result = await response.json();
                                    
                                    if (result.success && result.whatsappUrl) {
                                      window.open(result.whatsappUrl, '_blank');
                                      toast({
                                        title: "WhatsApp Opened!",
                                        description: `Ready to send to ${result.recipient}`,
                                      });
                                    } else {
                                      toast({
                                        title: "WhatsApp Failed",
                                        description: result.message || "Failed to generate WhatsApp link",
                                        variant: "destructive",
                                      });
                                    }
                                  } catch (error) {
                                    toast({
                                      title: "WhatsApp Error",
                                      description: "Failed to generate WhatsApp message",
                                      variant: "destructive",
                                    });
                                  }
                                }}
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <Phone className="w-4 h-4 mr-1" />
                                WhatsApp
                              </Button>
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRegenerateAgreement(rental.id)}
                                disabled={regenerateAgreementMutation.isPending}
                                className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                data-testid={`button-regenerate-agreement-${rental.id}`}
                              >
                                <FileText className="w-4 h-4 mr-1" />
                                Regenerate
                              </Button>
                              
                              {rental.status !== 'cancelled' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    if (window.confirm(`Are you sure you want to cancel this rental booking for ${rental.vehicle}?`)) {
                                      try {
                                        const response = await fetch(`/api/staff/rentals/${rental.id}/cancel`, {
                                          method: 'PATCH',
                                          headers: {
                                            'Content-Type': 'application/json',
                                          },
                                          body: JSON.stringify({
                                            staffId: 1,
                                            staffUsername: "admin",
                                            reason: "Cancelled by staff"
                                          }),
                                        });
                                        
                                        if (response.ok) {
                                          toast({
                                            title: "Rental Cancelled!",
                                            description: `Rental booking for ${rental.vehicle} has been cancelled.`,
                                          });
                                          // Refresh the rentals list
                                          window.location.reload();
                                        } else {
                                          const errorData = await response.json();
                                          toast({
                                            title: "Cancel Failed",
                                            description: errorData.message || "Failed to cancel rental booking",
                                            variant: "destructive",
                                          });
                                        }
                                      } catch (error) {
                                        toast({
                                          title: "Cancel Error",
                                          description: "Failed to cancel rental booking",
                                          variant: "destructive",
                                        });
                                      }
                                    }
                                  }}
                                  className="text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                >
                                  <XCircle className="w-4 h-4 mr-1" />
                                  Cancel
                                </Button>
                              )}
                              
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={async () => {
                                  if (window.confirm(`Are you sure you want to delete this rental agreement for ${rental.vehicle}? This action cannot be undone.`)) {
                                    try {
                                      const response = await fetch(`/api/staff/rentals/${rental.id}`, {
                                        method: 'DELETE',
                                        headers: {
                                          'Content-Type': 'application/json',
                                        },
                                        body: JSON.stringify({
                                          staffId: 1,
                                          staffUsername: "admin"
                                        }),
                                      });
                                      
                                      if (response.ok) {
                                        toast({
                                          title: "Rental Deleted!",
                                          description: `Rental agreement for ${rental.vehicle} has been deleted.`,
                                        });
                                        // Refresh the rentals list
                                        window.location.reload();
                                      } else {
                                        const errorData = await response.json();
                                        toast({
                                          title: "Delete Failed",
                                          description: errorData.message || "Failed to delete rental agreement",
                                          variant: "destructive",
                                        });
                                      }
                                    } catch (error) {
                                      toast({
                                        title: "Delete Error",
                                        description: "Failed to delete rental agreement",
                                        variant: "destructive",
                                      });
                                    }
                                  }
                                }}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4 mr-1" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Calendar Tab */}
            <TabsContent value="calendar" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800">Booking Calendar</h2>
              </div>
              
              <div className="glass rounded-xl p-6">
                {calendarLoading ? (
                  <div className="text-center py-8">
                    <Calendar className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
                    <p>Loading calendar...</p>
                  </div>
                ) : (
                  <BookingCalendar bookings={(calendarBookings as any[]) || []} />
                )}
              </div>
            </TabsContent>

            {/* Deliveries Tab */}
            <TabsContent value="deliveries">
              <DeliverySection 
                staffId={staff.id} 
                staffName={staff.username} 
              />
            </TabsContent>

            {/* Invoices Tab */}
            <TabsContent value="invoices">
              <InvoiceGenerator />
            </TabsContent>

            {/* Vehicles Tab */}
            <TabsContent value="vehicles" className="space-y-4">
              <VehicleManagement />
            </TabsContent>

          </Tabs>
        </div>
      </div>

      {/* Re-upload Documents Modal */}
      <Dialog open={showReuploadModal} onOpenChange={setShowReuploadModal}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Re-upload Documents</DialogTitle>
            <DialogDescription>
              Re-upload documents for {reuploadCustomer?.fullName}. Select the files you want to update.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target as HTMLFormElement);
            const hasFiles = Array.from(formData.values()).some(value => 
              value instanceof File && value.size > 0
            );
            
            if (!hasFiles) {
              toast({
                title: "No Files Selected",
                description: "Please select at least one file to upload",
                variant: "destructive",
              });
              return;
            }
            
            if (reuploadCustomer) {
              reuploadDocumentsMutation.mutate({ 
                customerId: reuploadCustomer.id, 
                formData 
              });
            }
          }} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label htmlFor="icPassport" className="block text-sm font-medium text-gray-700 mb-1">
                  IC/Passport Document
                </label>
                <Input
                  id="icPassport"
                  name="icPassport"
                  type="file"
                  accept="image/*"
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>
              
              <div>
                <label htmlFor="driversLicense" className="block text-sm font-medium text-gray-700 mb-1">
                  Driver's License Document
                </label>
                <Input
                  id="driversLicense"
                  name="driversLicense"
                  type="file"
                  accept="image/*"
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>
              
              <div>
                <label htmlFor="utilityBill" className="block text-sm font-medium text-gray-700 mb-1">
                  Utility Bill Document
                </label>
                <Input
                  id="utilityBill"
                  name="utilityBill"
                  type="file"
                  accept="image/*"
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReuploadModal(false)}
                disabled={reuploadDocumentsMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reuploadDocumentsMutation.isPending}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {reuploadDocumentsMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Re-upload Documents
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Booking Request Management Component
function BookingRequestManagement() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { staff } = useAuth();
  const [completingBooking, setCompletingBooking] = useState<number | null>(null);
  const [activeRentalCompletion, setActiveRentalCompletion] = useState<{rentalId: number; customer: any} | null>(null);

  const { data: bookingRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ['/api/staff/booking-requests', statusFilter],
    queryFn: async () => {
      const url = statusFilter === "all" 
        ? '/api/staff/booking-requests'
        : `/api/staff/booking-requests?status=${statusFilter}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch booking requests');
      }
      return response.json();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ requestId, status, reason }: { requestId: number; status: string; reason?: string }) => {
      return apiRequest('PATCH', `/api/staff/booking-requests/${requestId}/status`, {
        status,
        staffId: staff?.id,
        reason: reason || undefined
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/booking-requests'] });
      toast({
        title: "Status Updated",
        description: "Booking request status has been updated successfully.",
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

  const handleStatusUpdate = (requestId: number, status: string, reason?: string) => {
    updateStatusMutation.mutate({ requestId, status, reason });
  };

  const completeBookingMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest('POST', `/api/staff/booking-requests/${requestId}/complete-booking`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Booking Activated!",
        description: "Now complete the vehicle handover process.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/staff/booking-requests'] });
      setCompletingBooking(null);
      // Navigate to rental completion form
      setActiveRentalCompletion({
        rentalId: data.rentalId,
        customer: data.customer
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Complete Booking Failed",
        description: error.message,
        variant: "destructive",
      });
      setCompletingBooking(null);
    },
  });

  const handleCompleteBooking = (requestId: number) => {
    setCompletingBooking(requestId);
    completeBookingMutation.mutate(requestId);
  };

  const deleteBookingMutation = useMutation({
    mutationFn: async (requestId: number) => {
      const response = await apiRequest('DELETE', `/api/staff/booking-requests/${requestId}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/booking-requests'] });
      toast({
        title: "Request Deleted",
        description: "Booking request has been deleted successfully.",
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

  const handleDeleteBooking = (requestId: number) => {
    if (confirm('Are you sure you want to delete this booking request? This action cannot be undone.')) {
      deleteBookingMutation.mutate(requestId);
    }
  };


  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full">Pending</span>;
      case 'confirmed':
        return <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">Confirmed</span>;
      case 'rejected':
        return <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full">Rejected</span>;
      default:
        return <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">{status}</span>;
    }
  };

  // If we're in rental completion mode, show the rental form
  if (activeRentalCompletion) {
    return (
      <RentalCompletionForm 
        rentalId={activeRentalCompletion.rentalId}
        customer={activeRentalCompletion.customer}
        onComplete={() => {
          setActiveRentalCompletion(null);
          queryClient.invalidateQueries({ queryKey: ['/api/staff/booking-requests'] });
        }}
        onCancel={() => setActiveRentalCompletion(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Booking Requests</h2>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Requests</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4">
        {requestsLoading ? (
          <div className="glass rounded-xl p-8 text-center">
            <ClipboardList className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
            <p>Loading booking requests...</p>
          </div>
        ) : !bookingRequests || (bookingRequests as any[]).length === 0 ? (
          <div className="glass rounded-xl p-8 text-center">
            <ClipboardList className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <p className="text-slate-600">No booking requests found</p>
            <p className="text-sm text-slate-500 mt-2">
              {statusFilter === "all" ? "No requests have been submitted yet" : `No ${statusFilter} requests found`}
            </p>
          </div>
        ) : (
          (bookingRequests as any[]).map((request: any) => (
            <Card key={request.id} className="glass hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center">
                    <ClipboardList className="w-5 h-5 mr-2 text-blue-600" />
                    Request #{request.id}
                  </CardTitle>
                  {getStatusBadge(request.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-700">Customer Details</h4>
                    <div className="text-sm space-y-1">
                      <p><strong>Name:</strong> {request.customerName}</p>
                      <p><strong>Email:</strong> {request.customerEmail}</p>
                      <p><strong>Phone:</strong> {request.customerPhone}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-slate-700">Booking Details</h4>
                    <div className="text-sm space-y-1">
                      <p><strong>Vehicle:</strong> {request.vehicleName}</p>
                      <p><strong>Period:</strong> {new Date(request.startDate).toLocaleDateString()} - {new Date(request.endDate).toLocaleDateString()}</p>
                      <p><strong>Duration:</strong> {request.totalDays} days</p>
                      <p><strong>Requested:</strong> {new Date(request.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {request.customerMessage && (
                  <div className="border-t border-slate-200 pt-3">
                    <h4 className="font-semibold text-slate-700 mb-2">Customer Message</h4>
                    <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                      "{request.customerMessage}"
                    </p>
                  </div>
                )}

                {request.status === 'pending' && (
                  <div className="border-t border-slate-200 pt-3">
                    <div className="flex gap-2 mb-2">
                      <Button
                        size="sm"
                        onClick={() => handleStatusUpdate(request.id, 'confirmed')}
                        disabled={updateStatusMutation.isPending}
                        className="bg-green-600 hover:bg-green-700"
                        data-testid={`button-confirm-request-${request.id}`}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Confirm Booking
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatusUpdate(request.id, 'rejected', 'Vehicle not available for selected dates')}
                        disabled={updateStatusMutation.isPending}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                        data-testid={`button-reject-request-${request.id}`}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject Request
                      </Button>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteBooking(request.id)}
                      disabled={deleteBookingMutation.isPending}
                      className="text-red-700 border-red-300 hover:bg-red-50 w-full"
                      data-testid={`button-delete-request-${request.id}`}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete Request
                    </Button>
                  </div>
                )}

                {request.status === 'confirmed' && (
                  <div className="border-t border-slate-200 pt-3">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm text-green-700 font-medium">
                        ✅ Booking Approved - Ready for Collection
                      </div>
                    </div>
                    <Button
                      onClick={() => handleCompleteBooking(request.id)}
                      disabled={completingBooking === request.id}
                      className="bg-blue-600 hover:bg-blue-700 w-full"
                      data-testid={`button-complete-booking-${request.id}`}
                    >
                      {completingBooking === request.id ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Processing...
                        </>
                      ) : (
                        <>
                          📋 Complete Booking (Start Rental Agreement)
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-slate-500 mt-2 text-center">
                      This will begin the vehicle handover process: photos, mileage, fuel level, and signature
                    </p>
                  </div>
                )}

                {request.status !== 'pending' && request.status !== 'confirmed' && request.statusUpdatedAt && (
                  <div className="border-t border-slate-200 pt-3 text-sm text-slate-500">
                    Status updated on: {new Date(request.statusUpdatedAt).toLocaleString()}
                    {request.staffUsername && ` by ${request.staffUsername}`}
                    {request.statusReason && (
                      <p className="mt-1">
                        <strong>Reason:</strong> {request.statusReason}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

// Vehicle Management Component
const vehicleSchema = z.object({
  name: z.string().min(1, "Vehicle name is required"),
  category: z.string().min(1, "Category is required"),
  photoUrl: z.string().optional(),
  mileageLimit: z.union([z.number(), z.string()]).transform((val) => {
    if (typeof val === 'string') {
      if (val === '') return 0;
      const num = parseInt(val);
      return isNaN(num) ? 0 : num;
    }
    return val;
  }).refine((val) => val >= 0, "Mileage limit must be 0 or greater"),
  isActive: z.boolean().default(true),
});

type VehicleData = z.infer<typeof vehicleSchema>;

function VehicleManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<any>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [cropperOpen, setCropperOpen] = useState(false);
  const [selectedImageSrc, setSelectedImageSrc] = useState<string>('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: vehicles = [], isLoading: vehiclesLoading } = useQuery({
    queryKey: ['/api/staff/vehicles'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const form = useForm<VehicleData>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      name: "",
      category: "",
      photoUrl: "",
      mileageLimit: 0,
      isActive: true,
    },
  });

  // Photo file selection handler - opens cropping interface
  const handlePhotoSelect = (file: File) => {
    setPendingFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImageSrc(reader.result as string);
      setCropperOpen(true);
    };
    reader.readAsDataURL(file);
  };

  // Photo upload handler after cropping
  const handlePhotoUpload = async (croppedBlob: Blob) => {
    if (!pendingFile) return;
    
    setUploadingPhoto(true);
    setCropperOpen(false);
    
    try {
      const formData = new FormData();
      // Create a new file from the cropped blob with 4:3 ratio enforced
      const croppedFile = new File(
        [croppedBlob], 
        `cropped_${pendingFile.name}`, 
        { type: 'image/jpeg' }
      );
      formData.append('vehiclePhoto', croppedFile);

      const response = await fetch('/api/staff/vehicles/upload-photo', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload photo');
      }

      const result = await response.json();
      form.setValue('photoUrl', result.photoUrl);
      
      toast({
        title: "Photo Uploaded",
        description: "Vehicle photo has been cropped and uploaded successfully in 4:3 ratio.",
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload photo",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
      setPendingFile(null);
      setSelectedImageSrc('');
    }
  };

  // Cancel cropping
  const handleCropCancel = () => {
    setCropperOpen(false);
    setPendingFile(null);
    setSelectedImageSrc('');
  };

  const createVehicleMutation = useMutation({
    mutationFn: async (data: VehicleData) => {
      return apiRequest('POST', '/api/staff/vehicles', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] }); // Also invalidate public vehicles
      toast({
        title: "Vehicle Created",
        description: "Vehicle has been created successfully.",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Creation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: async (data: VehicleData) => {
      return apiRequest('PATCH', `/api/staff/vehicles/${editingVehicle.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] }); // Also invalidate public vehicles
      toast({
        title: "Vehicle Updated",
        description: "Vehicle has been updated successfully.",
      });
      setIsDialogOpen(false);
      setEditingVehicle(null);
      form.reset();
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
      queryClient.invalidateQueries({ queryKey: ['/api/vehicles'] }); // Also invalidate public vehicles
      toast({
        title: "Vehicle Deleted",
        description: "Vehicle has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Deletion Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VehicleData) => {
    if (editingVehicle) {
      updateVehicleMutation.mutate(data);
    } else {
      createVehicleMutation.mutate(data);
    }
  };

  const handleEdit = (vehicle: any) => {
    setEditingVehicle(vehicle);
    form.reset({
      name: vehicle.name,
      category: vehicle.category,
      photoUrl: vehicle.photoUrl || '',
      mileageLimit: vehicle.mileageLimit,
      isActive: vehicle.isActive,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (vehicleId: number) => {
    if (confirm("Are you sure you want to delete this vehicle?")) {
      deleteVehicleMutation.mutate(vehicleId);
    }
  };

  const handleNewVehicle = () => {
    setEditingVehicle(null);
    form.reset({
      name: "",
      category: "",
      photoUrl: "",
      mileageLimit: 0,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">Vehicle Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNewVehicle} className="btn-gradient">
              <Plus className="w-4 h-4 mr-2" />
              Add Vehicle
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}
              </DialogTitle>
              <DialogDescription>
                {editingVehicle ? "Update vehicle information" : "Add a new vehicle to the fleet"}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vehicle Name</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="e.g., Honda Civic 2023"
                          className="input-glass"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="e.g., Sedan, SUV, Compact"
                          className="input-glass"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Vehicle Photo Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-slate-700">Vehicle Photo</label>
                  {form.watch('photoUrl') && (
                    <div className="mb-2">
                      <img 
                        src={form.watch('photoUrl')} 
                        alt="Vehicle preview" 
                        className="w-full h-32 object-cover rounded-lg border border-slate-200"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handlePhotoSelect(file);
                        }
                      }}
                      className="hidden"
                      id="vehicle-photo-upload"
                    />
                    <label
                      htmlFor="vehicle-photo-upload"
                      className="cursor-pointer px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-2"
                    >
                      <Car className="w-4 h-4" />
                      {uploadingPhoto ? 'Uploading...' : 'Choose Photo'}
                    </label>
                    {form.watch('photoUrl') && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => form.setValue('photoUrl', '')}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">Upload a photo of the vehicle for public display</p>
                </div>
                
                <FormField
                  control={form.control}
                  name="mileageLimit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mileage Limit (km)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          placeholder="e.g., 300"
                          className="input-glass"
                          onChange={(e) => {
                            const value = e.target.value;
                            if (value === '') {
                              field.onChange('');
                            } else {
                              field.onChange(parseInt(value) || 0);
                            }
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createVehicleMutation.isPending || updateVehicleMutation.isPending}
                    className="btn-gradient"
                  >
                    {editingVehicle ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {vehiclesLoading ? (
          <div className="glass rounded-xl p-8 text-center">
            <Car className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
            <p>Loading vehicles...</p>
          </div>
        ) : !vehicles || (vehicles as any[]).length === 0 ? (
          <div className="glass rounded-xl p-8 text-center">
            <Car className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <p className="text-slate-600">No vehicles found</p>
            <p className="text-sm text-slate-500 mt-2">Add your first vehicle to get started</p>
          </div>
        ) : (
          (vehicles as any[]).map((vehicle: any) => (
            <Card key={vehicle.id} className="glass hover:shadow-lg transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center">
                    <Car className="w-5 h-5 mr-2 text-blue-600" />
                    {vehicle.name}
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${vehicle.isActive ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(vehicle)}
                      className="text-blue-500 hover:bg-blue-50"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(vehicle.id)}
                      className="text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-slate-600">Category</p>
                    <p className="font-medium">{vehicle.category}</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Mileage Limit</p>
                    <p className="font-medium">{vehicle.mileageLimit.toLocaleString()} km</p>
                  </div>
                  <div>
                    <p className="text-slate-600">Status</p>
                    <p className={`font-medium ${vehicle.isActive ? 'text-green-600' : 'text-red-600'}`}>
                      {vehicle.isActive ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200">
                  <p className="text-xs text-slate-500">
                    Vehicle ID: {vehicle.id} • Created: {new Date(vehicle.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Image Cropper Modal */}
      <ImageCropper
        src={selectedImageSrc}
        onCropComplete={handlePhotoUpload}
        onCancel={handleCropCancel}
        isOpen={cropperOpen}
        aspectRatio={4/3}
      />
    </div>
  );
}