import { UserCheck, UserPlus, Bus, Shield, Car } from "lucide-react";
import bpcrLogoPath from "@assets/LogoBPCR-Small_1756613296893.png";

interface RoleSelectionProps {
  onViewChange: (view: string) => void;
}

export default function RoleSelection({ onViewChange }: RoleSelectionProps) {
  return (
    <div className="max-w-md mx-auto animate-fade-in">
      <div className="glass rounded-2xl p-8 text-center">
        <div className="flex items-center justify-center mb-6">
          <img src={bpcrLogoPath} alt="BPCR Logo" className="w-44 h-36 object-contain" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">Budget Plus Bookings</h2>
        <p className="text-slate-600 mb-6">By AK13 - Akib</p>
        
        {/* View Our Vehicles Section */}
        <button 
          onClick={() => onViewChange('vehicle-viewing')}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 flex items-center justify-center space-x-3 mb-6 shadow-lg"
        >
          <Car size={20} />
          <span>View Our Vehicles</span>
        </button>
        
        <div className="border-t border-slate-200 pt-6 mb-6">
          <p className="text-slate-500 text-sm mb-4">Or choose your role to get started:</p>
        </div>
        
        <div className="space-y-4">
          <button 
            onClick={() => onViewChange('customer-login')}
            className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white py-4 rounded-xl font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-300 flex items-center justify-center space-x-3"
          >
            <UserCheck size={20} />
            <span>Existing Customer</span>
          </button>
          
          <button 
            onClick={() => onViewChange('customer-registration')}
            className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-4 rounded-xl font-semibold hover:from-red-600 hover:to-red-700 transition-all duration-300 flex items-center justify-center space-x-3"
          >
            <UserPlus size={20} />
            <span>New Customer</span>
          </button>
          
          <button 
            onClick={() => onViewChange('staff-login')}
            className="w-full border-2 border-slate-300 text-slate-700 py-4 rounded-xl font-semibold hover:bg-slate-50 transition-all duration-300 flex items-center justify-center space-x-3"
          >
            <Bus size={20} />
            <span>Budget+ Staff Login</span>
          </button>
          
          <button 
            onClick={() => onViewChange('admin-login')}
            className="w-full border-2 border-blue-300 text-blue-700 py-4 rounded-xl font-semibold hover:bg-blue-50 transition-all duration-300 flex items-center justify-center space-x-3"
          >
            <Shield size={20} />
            <span>Admin Login</span>
          </button>
        </div>
      </div>
    </div>
  );
}
