import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { type Invoice } from "@shared/schema";
import { Receipt, Plus, Trash2, Calendar, Car, DollarSign, Download, User } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";

const invoiceFormSchema = z.object({
  customerName: z.string().min(1, "Customer name is required"),
  invoiceDate: z.string().min(1, "Invoice date is required"),
  vehicleRented: z.string().min(1, "Vehicle rented is required"),
  totalDays: z.number().min(1, "Total days must be at least 1"),
  totalAmount: z.number().min(0, "Total amount must be greater than 0"),
});

type InvoiceFormData = z.infer<typeof invoiceFormSchema>;

export default function InvoiceGenerator() {
  const { toast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<InvoiceFormData>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      customerName: "",
      invoiceDate: new Date().toISOString().split('T')[0],
      vehicleRented: "",
      totalDays: 1,
      totalAmount: 0,
    },
  });

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['/api/staff/invoices'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const invoiceList = Array.isArray(invoices) ? invoices : [];

  const createMutation = useMutation({
    mutationFn: async (data: InvoiceFormData) => {
      // Ensure totalAmount is sent as string
      const invoiceData = {
        ...data,
        totalAmount: data.totalAmount.toString()
      };
      return apiRequest('POST', '/api/staff/invoices', invoiceData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/invoices'] });
      setShowAddForm(false);
      form.reset();
      toast({
        title: "Success",
        description: "Invoice generated successfully.",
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

  const deleteMutation = useMutation({
    mutationFn: async (invoiceId: number) => {
      return apiRequest('DELETE', `/api/staff/invoices/${invoiceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/staff/invoices'] });
      toast({
        title: "Success",
        description: "Invoice deleted successfully.",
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

  const onSubmit = (data: InvoiceFormData) => {
    createMutation.mutate(data);
  };

  const downloadInvoicePDF = async (invoice: Invoice) => {
    try {
      const response = await fetch(`/api/staff/invoices/${invoice.id}/download`);
      if (!response.ok) throw new Error('Failed to download invoice');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice.id}-${new Date(invoice.invoiceDate).toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Download Complete",
        description: "Invoice PDF has been downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="glass rounded-xl p-4 text-center">
          <Receipt className="w-8 h-8 mx-auto mb-2 text-blue-500 animate-pulse" />
          <p>Loading invoices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <Receipt className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Invoice Generator</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">Quick invoice generation</p>
          </div>
        </div>

        <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700">
              <Plus className="w-4 h-4 mr-2" />
              Generate Invoice
            </Button>
          </DialogTrigger>
          <DialogContent className="stable-dialog">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <Receipt className="w-5 h-5 mr-2" />
                Generate New Invoice
              </DialogTitle>
              <DialogDescription className="text-slate-600 dark:text-slate-400">
                Create a new invoice for Drive KL Executive Sdn Bhd
              </DialogDescription>
            </DialogHeader>

            {/* Company Info Display */}
            <div className="glass-dark rounded-lg p-4 mb-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-100">Drive KL Executive Sdn Bhd</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">UOB Bank - 7203015678</p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="customerName" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Customer Name
                  </Label>
                  <Input
                    {...form.register("customerName")}
                    placeholder="Enter customer name"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="invoiceDate" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Invoice Date
                  </Label>
                  <Input
                    {...form.register("invoiceDate")}
                    type="date"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="vehicleRented" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Vehicle Rented
                  </Label>
                  <Input
                    {...form.register("vehicleRented")}
                    placeholder="e.g., BMW X5 White"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="totalDays" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Total Days
                  </Label>
                  <Input
                    {...form.register("totalDays", { valueAsNumber: true })}
                    type="number"
                    min="1"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <Label htmlFor="totalAmount" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Total Amount (RM)
                  </Label>
                  <Input
                    {...form.register("totalAmount", { valueAsNumber: true })}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                  className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-semibold"
                >
                  {createMutation.isPending ? "Generating..." : "Generate Invoice"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Invoices List */}
      {invoices.length === 0 ? (
        <Card className="glass">
          <CardContent className="p-8 text-center">
            <Receipt className="w-16 h-16 mx-auto mb-4 text-slate-400" />
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-2">No Invoices Generated</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-4">Generate your first invoice to get started</p>
            <Button 
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Generate First Invoice
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {invoiceList.map((invoice: Invoice) => (
            <Card key={invoice.id} className="glass">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center text-lg">
                    <Receipt className="w-5 h-5 mr-2 text-purple-600" />
                    Invoice #{invoice.id}
                  </CardTitle>
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => downloadInvoicePDF(invoice)}
                      variant="outline"
                      size="sm"
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={() => deleteMutation.mutate(invoice.id)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Date</p>
                      <p className="font-medium text-slate-800 dark:text-slate-100">
                        {new Date(invoice.invoiceDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Car className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Vehicle</p>
                      <p className="font-medium text-slate-800 dark:text-slate-100">{invoice.vehicleRented}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Amount</p>
                      <p className="font-medium text-slate-800 dark:text-slate-100">RM {invoice.totalAmount}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Days</p>
                      <p className="font-medium text-slate-800 dark:text-slate-100">{invoice.totalDays}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}