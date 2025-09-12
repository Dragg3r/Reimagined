import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import HomePage from "@/pages/HomePage";
import VehicleViewing from "@/pages/VehicleViewing";
import CustomerPortal from "@/pages/CustomerPortal";

// Route wrapper components
const StaffDashboardPage = () => <HomePage initialView="staff-dashboard" />;
const CustomerPortalPage = () => <HomePage initialView="customer-portal" />;
const VehicleViewingPage = () => <HomePage initialView="vehicle-viewing" />;
const CustomerRegistrationPage = () => <HomePage initialView="customer-registration" />;
const CustomerLoginPage = () => <HomePage initialView="customer-login" />;
const StaffLoginPage = () => <HomePage initialView="staff-login" />;
const AdminLoginPage = () => <HomePage initialView="admin-login" />;

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/staff-dashboard" component={StaffDashboardPage} />
      <Route path="/customer-portal" component={CustomerPortalPage} />
      <Route path="/vehicle-viewing" component={VehicleViewingPage} />
      <Route path="/customer-registration" component={CustomerRegistrationPage} />
      <Route path="/customer-login" component={CustomerLoginPage} />
      <Route path="/staff-login" component={StaffLoginPage} />
      <Route path="/admin-login" component={AdminLoginPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
          <TooltipProvider>
            <div className="font-inter">
              <Toaster />
              <Router />
            </div>
          </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
