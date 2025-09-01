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
import { 
  Users, FileText, LogOut, Calendar, 
  Truck, Receipt, Download, Car, Badge, Phone, Mail, MapPin, Eye, Ban, Plus, Edit, Trash2, Shield, Clock, ArrowLeft, Home, XCircle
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

interface StaffDashboardProps {
  onViewChange: (view: string) => void;
}

export default function StaffDashboard({ onViewChange }: StaffDashboardProps) {
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const [changelogAuth, setChangelogAuth] = useState({ username: "", password: "" });
  const [changelogAuthenticated, setChangelogAuthenticated] = useState(false);
  const [selectedStaffMember, setSelectedStaffMember] = useState<number | null>(null);
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [staffLogs, setStaffLogs] = useState([]);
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
              <TabsTrigger 
                value="changelog" 
                className="flex flex-col items-center py-2 px-1 text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                <Shield className="w-4 h-4 mb-1" />
                Changelog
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
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                if (customer.icPassportUrl) {
                                  window.open(customer.icPassportUrl, '_blank');
                                } else {
                                  toast({
                                    title: "No Document",
                                    description: "IC/Passport document not found",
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
                              onClick={() => {
                                if (customer.utilityBillUrl) {
                                  window.open(customer.utilityBillUrl, '_blank');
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
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Rentals Tab */}
            <TabsContent value="rentals" className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0">
                <h2 className="text-xl font-bold text-slate-800">Rental Agreements</h2>
                <div className="flex items-center space-x-2">
                  <Select value={selectedFilter} onValueChange={setSelectedFilter}>
                    <SelectTrigger className="w-40 glass-input">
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
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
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
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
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
                          <div className="flex items-center justify-between">
                            <p className="text-xs text-slate-500">
                              Customer ID: {rental.customerId} • Created: {new Date(rental.createdAt).toLocaleDateString()}
                            </p>
                            <div className="flex items-center space-x-2">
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
                                            staffId: staffUser?.id || 1,
                                            staffUsername: staffUser?.username || "admin",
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
                                          staffId: staffUser?.id || 1,
                                          staffUsername: staffUser?.username || "admin"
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

            {/* Changelog Tab */}
            <TabsContent value="changelog" className="space-y-4">
              <div className="glass rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center">
                    <Shield className="w-5 h-5 mr-2 text-blue-500" />
                    Staff Activity Changelog
                  </h2>
                </div>

                {!changelogAuthenticated ? (
                  <div className="max-w-md mx-auto">
                    <div className="text-center mb-6">
                      <Shield className="w-12 h-12 mx-auto mb-4 text-yellow-500" />
                      <h3 className="text-lg font-semibold text-slate-800 mb-2">Restricted Access</h3>
                      <p className="text-slate-600">Please enter superstaff credentials to view the changelog</p>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Username</label>
                        <input
                          type="text"
                          value={changelogAuth.username}
                          onChange={(e) => setChangelogAuth(prev => ({ ...prev, username: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter username"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Password</label>
                        <input
                          type="password"
                          value={changelogAuth.password}
                          onChange={(e) => setChangelogAuth(prev => ({ ...prev, password: e.target.value }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter password"
                        />
                      </div>
                      <Button
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/staff/logs/view', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify(changelogAuth)
                            });
                            
                            if (response.ok) {
                              const logs = await response.json();
                              setStaffLogs(logs);
                              setChangelogAuthenticated(true);
                              
                              // Also fetch staff members for filtering
                              try {
                                const staffResponse = await fetch('/api/staff/members');
                                if (staffResponse.ok) {
                                  const members = await staffResponse.json();
                                  setStaffMembers(members);
                                }
                              } catch (err) {
                                console.error('Failed to fetch staff members:', err);
                              }
                              
                              toast({
                                title: "Access Granted",
                                description: "Changelog loaded successfully."
                              });
                            } else {
                              toast({
                                title: "Access Denied",
                                description: "Invalid superstaff credentials.",
                                variant: "destructive"
                              });
                            }
                          } catch (error) {
                            toast({
                              title: "Error",
                              description: "Failed to authenticate. Please try again.",
                              variant: "destructive"
                            });
                          }
                        }}
                        className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                      >
                        <Shield className="w-4 h-4 mr-2" />
                        Access Changelog
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 space-y-2 sm:space-y-0">
                      <div className="flex items-center space-x-4">
                        <p className="text-slate-600">Activity Logs</p>
                        <Select value={selectedStaffMember?.toString() || "all"} onValueChange={(value) => setSelectedStaffMember(value === "all" ? null : parseInt(value))}>
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="All Staff Members" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Staff Members</SelectItem>
                            {staffMembers.map((member) => (
                              <SelectItem key={member.id} value={member.id.toString()}>
                                {member.username} (ID: {member.id})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          onClick={async () => {
                            try {
                              const response = await fetch('/api/staff/logs/view', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ 
                                  ...changelogAuth, 
                                  staffId: selectedStaffMember 
                                })
                              });
                              
                              if (response.ok) {
                                const logs = await response.json();
                                setStaffLogs(logs);
                                toast({
                                  title: "Logs Updated",
                                  description: selectedStaffMember ? 
                                    `Showing logs for staff ID ${selectedStaffMember}` : 
                                    "Showing all staff logs"
                                });
                              }
                            } catch (error) {
                              toast({
                                title: "Error",
                                description: "Failed to update logs",
                                variant: "destructive"
                              });
                            }
                          }}
                          size="sm"
                          variant="outline"
                        >
                          <Clock className="w-4 h-4 mr-1" />
                          Refresh
                        </Button>
                      </div>
                      <Button
                        onClick={() => {
                          setChangelogAuthenticated(false);
                          setStaffLogs([]);
                          setStaffMembers([]);
                          setSelectedStaffMember(null);
                          setChangelogAuth({ username: "", password: "" });
                        }}
                        variant="outline"
                        size="sm"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Lock
                      </Button>
                    </div>

                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {staffLogs.length === 0 ? (
                        <div className="text-center py-8">
                          <Clock className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                          <p className="text-slate-600">No activity logs found</p>
                        </div>
                      ) : (
                        staffLogs
                          .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                          .slice(0, 15)
                          .map((log: any) => {
                            const isLogin = log.action === 'STAFF_LOGIN';
                            const actionColor = isLogin ? 'text-green-600' : log.action.includes('DELETE') ? 'text-red-600' : 'text-blue-600';
                            const actionIcon = isLogin ? '🔐' : log.action.includes('DELETE') ? '🗑️' : log.action.includes('CREATE') ? '➕' : '✏️';
                            
                            return (
                              <div key={log.id} className={`glass-dark rounded-lg p-4 border ${isLogin ? 'border-green-200 bg-green-50' : 'border-slate-200'}`}>
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center">
                                    <span className="mr-2 text-lg">{actionIcon}</span>
                                    <span className="font-bold text-slate-800">{log.staffUsername}</span>
                                    <span className="text-sm text-slate-500 ml-2">ID: {log.staffId}</span>
                                    {isLogin && <span className="ml-2 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-semibold">LOGIN</span>}
                                  </div>
                                  <span className="text-xs text-slate-500 font-medium">
                                    {new Date(log.timestamp).toLocaleString()}
                                  </span>
                                </div>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mb-2">
                                  <div>
                                    <span className="text-slate-600">Action:</span>
                                    <span className={`font-bold ml-2 ${actionColor}`}>{log.action.replace(/_/g, ' ')}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-600">Target:</span>
                                    <span className="font-medium ml-2">{log.targetType} #{log.targetId || 'N/A'}</span>
                                  </div>
                                </div>

                                {/* Enhanced login details */}
                                {isLogin && log.details && (
                                  <div className="mt-3 pt-3 border-t border-green-200">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                      <div>
                                        <span className="text-slate-600">Login Time:</span>
                                        <span className="font-medium ml-2 text-green-700">
                                          {new Date(log.details.loginTime || log.timestamp).toLocaleString()}
                                        </span>
                                      </div>
                                      {log.details.ipAddress && (
                                        <div>
                                          <span className="text-slate-600">IP Address:</span>
                                          <span className="font-medium ml-2">{log.details.ipAddress}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {/* Other action details */}
                                {!isLogin && log.details && Object.keys(log.details).length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-slate-200">
                                    <span className="text-xs text-slate-600 font-medium">Change Details:</span>
                                    <div className="mt-1 text-xs">
                                      {Object.entries(log.details).map(([key, value]) => (
                                        <div key={key} className="mb-1">
                                          <span className="text-slate-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                                          <span className="ml-2 font-medium">
                                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

// Vehicle Management Component
const vehicleSchema = z.object({
  name: z.string().min(1, "Vehicle name is required"),
  category: z.string().min(1, "Category is required"),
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
      mileageLimit: 0,
      isActive: true,
    },
  });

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
    </div>
  );
}