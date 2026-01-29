import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { UserProvider } from "@/contexts/UserContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AdminAuthProvider, useAdminAuth } from "@/admin/contexts/AdminAuthContext";
import { lazy, Suspense } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Preloader from "@/components/Preloader";

// Admin pages
const AdminLogin = lazy(() => import("@/admin/pages/AdminLogin"));
const AdminLayout = lazy(() => import("@/admin/components/AdminLayout"));
const Dashboard = lazy(() => import("@/admin/pages/Dashboard"));
const Users = lazy(() => import("@/admin/pages/Users"));
const Content = lazy(() => import("@/admin/pages/Content"));
const Reports = lazy(() => import("@/admin/pages/Reports"));
const Analytics = lazy(() => import("@/admin/pages/Analytics"));
const Admins = lazy(() => import("@/admin/pages/Admins"));

const queryClient = new QueryClient();

// Admin loading fallback
const AdminLoader = () => (
  <div className="min-h-screen bg-slate-900 flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

// Protected admin route wrapper
const AdminProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { admin, isLoading } = useAdminAuth();
  
  if (isLoading) return <AdminLoader />;
  if (!admin) return <Navigate to="/tola1" replace />;
  
  return <>{children}</>;
};

// Admin routes component
const AdminRoutes = () => (
  <AdminAuthProvider>
    <Suspense fallback={<AdminLoader />}>
      <Routes>
        <Route path="/" element={<AdminLogin />} />
        <Route path="/dashboard" element={
          <AdminProtectedRoute>
            <AdminLayout><Dashboard /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="/users" element={
          <AdminProtectedRoute>
            <AdminLayout><Users /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="/content" element={
          <AdminProtectedRoute>
            <AdminLayout><Content /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="/reports" element={
          <AdminProtectedRoute>
            <AdminLayout><Reports /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="/analytics" element={
          <AdminProtectedRoute>
            <AdminLayout><Analytics /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="/admins" element={
          <AdminProtectedRoute>
            <AdminLayout><Admins /></AdminLayout>
          </AdminProtectedRoute>
        } />
        <Route path="*" element={<Navigate to="/tola1/dashboard" replace />} />
      </Routes>
    </Suspense>
  </AdminAuthProvider>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <UserProvider>
          <SocketProvider>
            <TooltipProvider>
              <Preloader />
              <Toaster />
              <Sonner />
              <BrowserRouter
                future={{
                  v7_startTransition: true,
                  v7_relativeSplatPath: true,
                }}
              >
                <Routes>
                  <Route path="/tola1/*" element={<AdminRoutes />} />
                  <Route path="/*" element={<Index />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </SocketProvider>
        </UserProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
