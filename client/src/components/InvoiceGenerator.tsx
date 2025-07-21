import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getQueryFn, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { insertInvoiceSchema, type Invoice } from "@shared/schema";
import { Receipt, Plus, Trash2, Calendar, Car, DollarSign } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { z } from "zod";

const invoiceFormSchema = insertInvoiceSchema.extend({
  invoiceDate: z.string().min(1, "Invoice date is required"),
});

type InvoiceFormData = z.infer<typeof invoiceFormSchema>;

export default function InvoiceGenerator() {
  const [showAddForm, setShowAddForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<InvoiceFormData>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      invoiceDate: new Date().toISOString().split('T')[0],
      vehicleRented: "",
      totalDays: 1,
      totalAmount: "0",
    },
  });

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['/api/staff/invoices'],
    queryFn: getQueryFn({ on401: "throw" }),
  });

  const createMutation = useMutation({
    mutationFn: async (data: InvoiceFormData) => {
      const invoiceData = {
        ...data,
        invoiceDate: new Date(data.invoiceDate),
        totalAmount: data.totalAmount,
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
                    {...form.register("totalAmount")}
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

      {/* Invoice List */}
      <div className="grid gap-4">
        {!invoices?.length ? (
          <div className="glass rounded-xl p-8 text-center">
            <Receipt className="w-12 h-12 mx-auto mb-4 text-slate-400" />
            <p className="text-slate-600 dark:text-slate-400">No invoices generated yet</p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">
              Generate your first invoice to get started
            </p>
          </div>
        ) : (
          invoices.map((invoice: Invoice) => (
            <Card key={invoice.id} className="glass">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center">
                    <Receipt className="w-5 h-5 mr-2 text-purple-600" />
                    Invoice #{invoice.id.toString().padStart(4, '0')}
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    <div className="text-right">
                      <p className="font-bold text-lg text-green-600">
                        RM {parseFloat(invoice.totalAmount).toFixed(2)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => deleteMutation.mutate(invoice.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 mr-2 text-blue-500" />
                    <div>
                      <p className="text-slate-600 dark:text-slate-400">Date</p>
                      <p className="font-medium">
                        {new Date(invoice.invoiceDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <Car className="w-4 h-4 mr-2 text-orange-500" />
                    <div>
                      <p className="text-slate-600 dark:text-slate-400">Vehicle</p>
                      <p className="font-medium">{invoice.vehicleRented}</p>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-slate-600 dark:text-slate-400">Duration</p>
                    <p className="font-bold text-blue-600">
                      {invoice.totalDays} {invoice.totalDays === 1 ? 'day' : 'days'}
                    </p>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400">
                    <span>Drive KL Executive Sdn Bhd • UOB Bank - 7203015678</span>
                    <span>Generated: {new Date(invoice.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}