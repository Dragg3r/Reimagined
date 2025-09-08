import { Button } from "@/components/ui/button";
import { CheckCircle, Download, Home, Mail, Phone, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { ProcessingModal } from "@/components/ui/loading-spinner";

interface FinalConfirmationProps {
  onViewChange: (view: string) => void;
  agreementData: any;
}

export default function FinalConfirmation({ onViewChange, agreementData }: FinalConfirmationProps) {
  const [emailLoading, setEmailLoading] = useState(false);
  const [whatsappLoading, setWhatsappLoading] = useState(false);
  const [showWhatsappModal, setShowWhatsappModal] = useState(false);
  const { toast } = useToast();

  const handleDownload = () => {
    if (agreementData?.downloadUrl) {
      window.open(agreementData.downloadUrl, '_blank');
    }
  };

  const handleSendEmail = async () => {
    if (!agreementData?.rental?.id) return;
    
    setEmailLoading(true);
    try {
      const response = await fetch(`/api/rentals/${agreementData.rental.id}/send-email`, {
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
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendWhatsApp = async () => {
    if (!agreementData?.rental?.id) return;
    
    setWhatsappLoading(true);
    setShowWhatsappModal(true);
    
    // Add a small delay for better UX
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    try {
      const response = await fetch(`/api/rentals/${agreementData.rental.id}/send-whatsapp`, {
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
    } finally {
      setWhatsappLoading(false);
      setShowWhatsappModal(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="glass rounded-2xl p-8 text-center">
        <div className="w-20 h-20 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl mx-auto mb-6 flex items-center justify-center">
          <CheckCircle className="text-white" size={40} />
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-4">Agreement Generated Successfully!</h2>
        <p className="text-slate-600 mb-8">Your rental agreement has been created and emailed to you.</p>
        
        <div className="glass-dark rounded-xl p-6 mb-8">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Agreement Summary</h3>
          <div className="grid md:grid-cols-2 gap-4 text-left">
            <div>
              <p className="text-sm text-slate-600">Customer</p>
              <p className="font-semibold text-slate-800">{agreementData?.customerName || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Vehicle</p>
              <p className="font-semibold text-slate-800">{agreementData?.vehicle || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Rental Period</p>
              <p className="font-semibold text-slate-800">{agreementData?.period || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Total Amount</p>
              <p className="font-semibold text-green-600 text-lg">
                RM {agreementData?.total || '0.00'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center space-y-4">
          <div className="flex justify-center space-x-4 flex-wrap gap-2">
            <Button 
              onClick={handleSendEmail}
              disabled={emailLoading}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-3 transition-all duration-200 hover:scale-105"
            >
              {emailLoading ? (
                <>
                  <Loader2 className="mr-2 animate-spin" size={16} />
                  <span className="animate-pulse">Sending...</span>
                </>
              ) : (
                <>
                  <Mail className="mr-2" size={16} />
                  Send via Email
                </>
              )}
            </Button>
            
            <Button 
              onClick={handleSendWhatsApp}
              disabled={whatsappLoading}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white px-6 py-3 transition-all duration-200 hover:scale-105"
            >
              {whatsappLoading ? (
                <>
                  <Loader2 className="mr-2 animate-spin" size={16} />
                  <span className="animate-pulse">Preparing...</span>
                </>
              ) : (
                <>
                  <Phone className="mr-2" size={16} />
                  Send via WhatsApp
                </>
              )}
            </Button>
            
            <Button 
              onClick={handleDownload}
              variant="outline"
              className="px-6 py-3 transition-all duration-200 hover:scale-105 hover:bg-slate-50"
            >
              <Download className="mr-2" size={16} />
              Download PDF
            </Button>
          </div>
          
          <Button 
            onClick={() => onViewChange('role-selection')}
            variant="outline" 
            className="px-8 py-2"
          >
            <Home className="mr-2" size={16} />
            Return Home
          </Button>
        </div>
      </div>
      
      {/* WhatsApp Processing Modal */}
      <ProcessingModal 
        isOpen={showWhatsappModal}
        variant="whatsapp"
        message="Creating WhatsApp message with your rental agreement..."
      />
    </div>
  );
}
