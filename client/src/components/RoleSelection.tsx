import { UserCheck, UserPlus, Bus, Shield, Car, Eye, Sparkles } from "lucide-react";
import bpcrLogoPath from "@assets/LogoBPCR-Small_1756613296893.png";

interface RoleSelectionProps {
  onViewChange: (view: string) => void;
}

export default function RoleSelection({ onViewChange }: RoleSelectionProps) {
  return (
    <div className="max-w-6xl mx-auto p-4 animate-fade-in">
      {/* Hero Section */}
      <div className="text-center mb-12 animate-slideIn">
        <div className="flex items-center justify-center mb-6">
          <div className="glass-panel p-4 rounded-3xl">
            <img src={bpcrLogoPath} alt="BPCR Logo" className="w-32 h-28 object-contain" />
          </div>
        </div>
        <h1 className="text-4xl font-bold text-slate-800 mb-3 tracking-tight">Budget Plus Transport</h1>
        <div className="flex items-center justify-center text-slate-600">
          <span className="text-xs font-medium">Vehicle Rental System by AK13</span>
        </div>
      </div>

      {/* Vehicle Browsing Section */}
      <div className="mb-10">
        <div className="text-center mb-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Explore Our Fleet</h2>
          <p className="text-sm text-slate-500">Browse vehicles without logging in</p>
        </div>
        <div 
          onClick={() => onViewChange('vehicle-viewing')}
          className="group glass-panel hover:glass-hover p-8 rounded-3xl cursor-pointer transition-all duration-500 transform hover:scale-[1.02] bg-gradient-to-br from-blue-50/50 to-purple-50/50"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Eye className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                  View Our Vehicles
                </h3>
                <p className="text-sm text-slate-500 mt-1">Browse • Check Availability • Book Now</p>
              </div>
            </div>
            <Car className="w-12 h-12 text-slate-300 group-hover:text-blue-500 transition-colors" />
          </div>
          <div className="text-xs text-slate-400 uppercase tracking-wide font-medium">
            No Login Required
          </div>
        </div>
      </div>

      {/* Customer Access Section */}
      <div className="mb-10">
        <div className="text-center mb-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Customer Portal</h2>
          <p className="text-sm text-slate-500">Access your account or create new one</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div 
            onClick={() => onViewChange('customer-login')}
            className="group glass-panel hover:glass-hover p-8 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-[1.02]"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <UserCheck className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Sign In</h3>
                <p className="text-sm text-slate-500">Access your account</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">
              Existing Customers
            </p>
          </div>

          <div 
            onClick={() => onViewChange('customer-registration')}
            className="group glass-panel hover:glass-hover p-8 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-[1.02]"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <UserPlus className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Join Us</h3>
                <p className="text-sm text-slate-500">Create new account</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">
              New Customers
            </p>
          </div>
        </div>
      </div>

      {/* Staff & Administration Section */}
      <div>
        <div className="text-center mb-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Staff & Administration</h2>
          <p className="text-sm text-slate-500">Team member and system access</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div 
            onClick={() => onViewChange('staff-login')}
            className="group glass-panel hover:glass-hover p-8 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-[1.02] border border-slate-200/50"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-slate-600 to-slate-700 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Bus className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Staff Portal</h3>
                <p className="text-sm text-slate-500">Team member access</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">
              Budget+ Staff
            </p>
          </div>

          <div 
            onClick={() => onViewChange('admin-login')}
            className="group glass-panel hover:glass-hover p-8 rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-[1.02] border border-blue-200/50"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Admin Panel</h3>
                <p className="text-sm text-slate-500">System administration</p>
              </div>
            </div>
            <p className="text-xs text-slate-400 uppercase tracking-wide font-medium">
              System Admin
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
