import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import { AppShellLayout } from "@/layouts/AppShell";
import Properties from "@/pages/app/Properties";
import Leads from "@/pages/app/Leads";
import Deals from "@/pages/app/Deals";
import Calendar from "@/pages/app/Calendar";
import Finance from "@/pages/app/Finance";
import Team from "@/pages/app/Team";
import Reports from "@/pages/app/Reports";
import Settings from "@/pages/app/Settings";
import BrandUX from "@/pages/app/BrandUX";
import Clients from "@/pages/app/Clients";
import Documents from "@/pages/app/Documents";
import Messaging from "@/pages/app/Messaging";
import Notifications from "@/pages/app/Notifications";
import Permissions from "@/pages/app/Permissions";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route
              path="/app/*"
              element={<ProtectedRoute><AppShellLayout /></ProtectedRoute>}
            >
              <Route index element={<Dashboard />} />
              <Route path="listings" element={<Properties />} />
              <Route path="properties" element={<Properties />} />
              <Route path="leads" element={<Leads />} />
              <Route path="clients" element={<Clients />} />
              <Route path="deals" element={<Deals />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="documents" element={<Documents />} />
              <Route path="finance" element={<Finance />} />
              <Route path="messaging" element={<Messaging />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="analytics" element={<Reports />} />
              <Route path="team" element={<Team />} />
              <Route path="reports" element={<Reports />} />
              <Route path="brand-ux" element={<BrandUX />} />
              <Route path="permissions" element={<Permissions />} />
              <Route path="settings" element={<Settings />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
