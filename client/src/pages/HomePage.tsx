import { useState } from "react";
import RoleSelection from "@/components/RoleSelection";
import CustomerRegistration from "@/components/CustomerRegistration";
import CustomerLogin from "@/components/CustomerLogin";
import TermsConditions from "@/components/TermsConditions";
import RentalForm from "@/components/RentalForm";
import StaffDashboard from "@/components/StaffDashboard";
import StaffLogin from "@/components/StaffLogin";
import AdminLogin from "@/components/AdminLogin";
import FinalConfirmation from "@/components/FinalConfirmation";
import VehicleViewing from "@/pages/VehicleViewing";
import CustomerPortal from "@/pages/CustomerPortal";
import { useAuth } from "@/hooks/useAuth";
import { Car, Bell, ArrowLeft, Home } from "lucide-react";
import reimaginedLogoPath from "@assets/reimagined-rentalz-logo.png";

type View = 'role-selection' | 'customer-registration' | 'customer-login' | 'terms-conditions' | 'customer-portal' | 'rental-form' | 'staff-login' | 'staff-dashboard' | 'admin-login' | 'final-confirmation' | 'vehicle-viewing';

interface HomePageProps {
  initialView?: View;
}

export default function HomePage({ initialView = 'role-selection' }: HomePageProps) {
  const [currentView, setCurrentView] = useState<View>(initialView);
  const [agreementData, setAgreementData] = useState<any>(null);
  const { customer, staff } = useAuth();

  const handleViewChange = (view: string) => {
    setCurrentView(view as View);
  };

  const renderView = () => {
    switch (currentView) {
      case 'role-selection':
        return <RoleSelection onViewChange={handleViewChange} />;
      case 'customer-registration':
        return <CustomerRegistration onViewChange={handleViewChange} />;
      case 'customer-login':
        return <CustomerLogin onViewChange={handleViewChange} />;
      case 'terms-conditions':
        return <TermsConditions onViewChange={handleViewChange} />;
      case 'customer-portal':
        return <CustomerPortal onViewChange={handleViewChange} />;
      case 'rental-form':
        return <RentalForm onViewChange={handleViewChange} onComplete={setAgreementData} />;
      case 'staff-login':
        return <StaffLogin onViewChange={handleViewChange} />;
      case 'staff-dashboard':
        return <StaffDashboard onViewChange={handleViewChange} />;
      case 'admin-login':
        return <AdminLogin onViewChange={handleViewChange} />;
      case 'final-confirmation':
        return <FinalConfirmation onViewChange={handleViewChange} agreementData={agreementData} />;
      case 'vehicle-viewing':
        return <VehicleViewing 
          onNavigateBack={() => setCurrentView('role-selection')} 
          onNavigateToSignup={() => setCurrentView('customer-registration')}
          onNavigateToLogin={() => setCurrentView('customer-login')}
        />;
      default:
        return <RoleSelection onViewChange={handleViewChange} />;
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass fixed top-0 left-0 right-0 z-50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src={reimaginedLogoPath} alt="Reimagined Rentalz Logo" className="w-10 h-10 object-contain" />
            <div>
              <h1 className="text-xl font-bold text-slate-800">Reimagined Rentalz</h1>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setCurrentView('role-selection')}
              className="p-2 rounded-lg bg-black text-white hover:bg-gray-800 transition-colors"
              title="Home"
            >
              <Home size={16} />
            </button>
            <button 
              onClick={() => {
                // Simple back navigation logic
                if (currentView === 'customer-login' || currentView === 'staff-login' || currentView === 'admin-login') {
                  setCurrentView('role-selection');
                } else if (currentView === 'customer-registration') {
                  setCurrentView('role-selection'); 
                } else if (currentView === 'terms-conditions') {
                  setCurrentView('customer-login');
                } else if (currentView === 'rental-form') {
                  setCurrentView('terms-conditions');
                } else if (currentView === 'final-confirmation') {
                  setCurrentView('rental-form');
                } else if (currentView === 'staff-dashboard') {
                  setCurrentView('staff-login');
                } else {
                  setCurrentView('role-selection');
                }
              }}
              className="p-2 rounded-lg bg-black text-white hover:bg-gray-800 transition-colors"
              title="Back"
            >
              <ArrowLeft size={16} />
            </button>
            <button className="p-2 rounded-lg bg-black text-white hover:bg-gray-800 transition-colors">
              <Bell size={16} />
            </button>
            <div className="w-10 h-10 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center">
              <Car className="text-white" size={20} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 pb-8">
        <div className="max-w-7xl mx-auto px-4">
          {renderView()}
        </div>
      </main>
    </div>
  );
}
