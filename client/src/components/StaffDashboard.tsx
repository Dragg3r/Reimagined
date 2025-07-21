import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

import BookingCalendar from "./BookingCalendar";
import DeliverySection from "./DeliverySection";
import InvoiceGenerator from "./InvoiceGenerator";
import { 
  Users, FileText, LogOut, Calendar, 
  Truck, Receipt, Download, Car, Badge, Phone, Mail, MapPin, Eye, Ban
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Customer, Rental } from "@shared/schema";

interface StaffDashboardProps {
  onViewChange: (view: string) => void;
}

export default function StaffDashboard({ onViewChange }: StaffDashboardProps) {
  const [selectedFilter, setSelectedFilter] = useState("ALL");
  const { toast } = useToast();
  const { staff } = useAuth();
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Mobile-First Header */}
      <div className="glass fixed top-0 left-0 right-0 z-40 px-4 py-3 border-b border-white/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">Staff Dashboard</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">Welcome, {staff.username}</p>
            </div>
          </div>
          <Button
            onClick={() => onViewChange('role-selection')}
            variant="ghost"
            size="sm"
            className="text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-20 px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          <Tabs defaultValue="customers" className="space-y-6">
            {/* Mobile-Optimized Tab List */}
            <TabsList className="glass grid grid-cols-5 h-auto p-1 gap-1">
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
            </TabsList>

            {/* Customers Tab */}
            <TabsContent value="customers" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Customer Database</h2>
              </div>

              <div className="grid gap-4">
                {customersLoading ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <Users className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
                    <p>Loading customers...</p>
                  </div>
                ) : !customers?.length ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                    <p className="text-slate-600 dark:text-slate-400">No customers found</p>
                  </div>
                ) : (
                  customers.map((customer: Customer) => (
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
                              <p className="text-slate-800 dark:text-slate-100">{customer.fullName}</p>
                              <p className="text-sm text-slate-500 dark:text-slate-400 font-normal">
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
                              <p className="text-slate-600 dark:text-slate-400">Email</p>
                              <p className="font-medium truncate">{customer.email}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            <Phone className="w-4 h-4 mr-2 text-green-500" />
                            <div>
                              <p className="text-slate-600 dark:text-slate-400">Phone</p>
                              <p className="font-medium">{customer.phone}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center">
                            <MapPin className="w-4 h-4 mr-2 text-orange-500" />
                            <div>
                              <p className="text-slate-600 dark:text-slate-400">Status</p>
                              <p className={`font-medium ${customer.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                                {customer.status}
                              </p>
                            </div>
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
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Rental Agreements</h2>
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
                ) : !rentals?.length ? (
                  <div className="glass rounded-xl p-8 text-center">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                    <p className="text-slate-600 dark:text-slate-400">No rental agreements found</p>
                  </div>
                ) : (
                  rentals.map((rental: Rental) => (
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
                            <p className="text-slate-600 dark:text-slate-400">Duration</p>
                            <p className="font-bold text-blue-600">{rental.totalDays} days</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600 dark:text-slate-400">Start Date</p>
                            <p className="font-medium">{new Date(rental.startDate).toLocaleDateString()}</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600 dark:text-slate-400">End Date</p>
                            <p className="font-medium">{new Date(rental.endDate).toLocaleDateString()}</p>
                          </div>
                          
                          <div>
                            <p className="text-slate-600 dark:text-slate-400">Status</p>
                            <p className={`font-medium ${rental.status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>
                              {rental.status}
                            </p>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Customer ID: {rental.customerId} • Created: {new Date(rental.createdAt).toLocaleDateString()}
                          </p>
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
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Booking Calendar</h2>
              </div>
              
              <div className="glass rounded-xl p-6">
                {calendarLoading ? (
                  <div className="text-center py-8">
                    <Calendar className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
                    <p>Loading calendar...</p>
                  </div>
                ) : (
                  <BookingCalendar bookings={calendarBookings || []} />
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
          </Tabs>
        </div>
      </div>
    </div>
  );
}