import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Suspense, lazy } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { RoutePreloader } from "@/components/RoutePreloader";
import { PerformanceOptimizer } from "@/components/PerformanceOptimizer";
import { LighthouseMonitorWrapper } from "@/components/LighthouseMonitor";
import { AuthProvider } from "@/hooks/useAuth";
import { RealtimeProvider } from "@/providers/RealtimeProvider";
import ProtectedRoute from "@/components/auth/ProtectedRoute";

// Eager load critical routes
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import { AppShellLayout } from "@/layouts/AppShell";

// Lazy load Dashboard for better initial performance
const Dashboard = lazy(() => import("./pages/Dashboard"));

// Lazy load non-critical routes for code splitting
const Properties = lazy(() => import("@/pages/app/Properties"));
const Leads = lazy(() => import("@/pages/app/Leads"));
const Deals = lazy(() => import("@/pages/app/Deals"));
const Calendar = lazy(() => import("@/pages/app/Calendar"));
const Finance = lazy(() => import("@/pages/app/Finance"));
const Team = lazy(() => import("@/pages/app/Team"));
const Reports = lazy(() => import("@/pages/app/Reports"));
const Settings = lazy(() => import("@/pages/app/Settings"));
const BrandUX = lazy(() => import("@/pages/app/BrandUX"));
const Clients = lazy(() => import("@/pages/app/Clients"));
const Documents = lazy(() => import("@/pages/app/Documents"));
const Messages = lazy(() => import("@/pages/app/Messages"));
const Messaging = lazy(() => import("@/pages/app/Messaging"));
const Notifications = lazy(() => import("@/pages/app/Notifications"));
const Permissions = lazy(() => import("@/pages/app/Permissions"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Marketing pages
const Blog = lazy(() => import("@/pages/Blog"));
const BlogPost = lazy(() => import("@/pages/BlogPost"));
const CaseStudies = lazy(() => import("@/pages/CaseStudies"));
const CaseStudyDetail = lazy(() => import("@/pages/CaseStudyDetail"));
const Demo = lazy(() => import("@/pages/Demo"));

// Define route loaders for preloading
const routeLoaders = {
  '/app/properties': () => import("@/pages/app/Properties"),
  '/app/listings': () => import("@/pages/app/Properties"),
  '/app/leads': () => import("@/pages/app/Leads"),
  '/app/deals': () => import("@/pages/app/Deals"),
  '/app/calendar': () => import("@/pages/app/Calendar"),
  '/app/finance': () => import("@/pages/app/Finance"),
  '/app/team': () => import("@/pages/app/Team"),
  '/app/reports': () => import("@/pages/app/Reports"),
  '/app/analytics': () => import("@/pages/app/Reports"),
  '/app/settings': () => import("@/pages/app/Settings"),
  '/app/brand-ux': () => import("@/pages/app/BrandUX"),
  '/app/clients': () => import("@/pages/app/Clients"),
  '/app/documents': () => import("@/pages/app/Documents"),
  '/app/messages': () => import("@/pages/app/Messages"),
  '/app/messaging': () => import("@/pages/app/Messaging"),
  '/app/notifications': () => import("@/pages/app/Notifications"),
  '/app/permissions': () => import("@/pages/app/Permissions")
};

// Optimized QueryClient with performance settings
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
      retry: (failureCount, error: any) => {
        if (error?.status === 404) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <RealtimeProvider>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <PerformanceOptimizer>
              <RoutePreloader routes={routeLoaders} />
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route 
                  path="/blog" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <Blog />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/blog/:slug" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <BlogPost />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/case-studies" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <CaseStudies />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/case-studies/:slug" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <CaseStudyDetail />
                    </Suspense>
                  } 
                />
                <Route 
                  path="/demo" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <Demo />
                    </Suspense>
                  } 
                />
                <Route
                  path="/app/*"
                  element={<ProtectedRoute><AppShellLayout /></ProtectedRoute>}
                >
                  <Route index element={<Dashboard />} />
                  <Route 
                    path="listings" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Properties />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="properties" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Properties />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="leads" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Leads />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="clients" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Clients />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="deals" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Deals />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="calendar" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Calendar />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="documents" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Documents />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="finance" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Finance />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="messages" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Messages />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="messaging" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Messaging />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="notifications" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Notifications />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="analytics" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Reports />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="team" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Team />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="reports" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Reports />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="brand-ux" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <BrandUX />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="permissions" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Permissions />
                      </Suspense>
                    } 
                  />
                  <Route 
                    path="settings" 
                    element={
                      <Suspense fallback={<LoadingSpinner />}>
                        <Settings />
                      </Suspense>
                    } 
                  />
                </Route>
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route 
                  path="*" 
                  element={
                    <Suspense fallback={<LoadingSpinner />}>
                      <NotFound />
                    </Suspense>
                  } 
                />
                </Routes>
              </Suspense>
              <LighthouseMonitorWrapper 
                showInDevelopment={true}
                autoReport={import.meta.env.PROD}
                reportInterval={10}
              />
            </PerformanceOptimizer>
            </BrowserRouter>
          </RealtimeProvider>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
