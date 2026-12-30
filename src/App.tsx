import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import AuthCallback from "./pages/AuthCallback";
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Contas = lazy(() => import("./pages/Contas"));
const Transacoes = lazy(() => import("./pages/Transacoes"));
const Cartoes = lazy(() => import("./pages/Cartoes"));
const Investimentos = lazy(() => import("./pages/Investimentos"));
const Metas = lazy(() => import("./pages/Metas"));
const Relatorios = lazy(() => import("./pages/Relatorios"));
const Familia = lazy(() => import("./pages/Familia"));
const Empresa = lazy(() => import("./pages/Empresa"));
const Configuracoes = lazy(() => import("./pages/Configuracoes"));
const Admin = lazy(() => import("./pages/Admin"));
const GastosFixos = lazy(() => import("./pages/GastosFixos"));
const Ajuda = lazy(() => import("./pages/Ajuda"));
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<div className="min-h-screen grid place-items-center" role="status">Carregando…</div>}>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/contas" element={<ProtectedRoute><Contas /></ProtectedRoute>} />
          <Route path="/transacoes" element={<ProtectedRoute><Transacoes /></ProtectedRoute>} />
          <Route path="/cartoes" element={<ProtectedRoute><Cartoes /></ProtectedRoute>} />
          <Route path="/investimentos" element={<ProtectedRoute><Investimentos /></ProtectedRoute>} />
          <Route path="/metas" element={<ProtectedRoute><Metas /></ProtectedRoute>} />
          <Route path="/relatorios" element={<ProtectedRoute><Relatorios /></ProtectedRoute>} />
          <Route path="/familia" element={<ProtectedRoute><Familia /></ProtectedRoute>} />
          <Route path="/empresa" element={<ProtectedRoute><Empresa /></ProtectedRoute>} />
          <Route path="/configuracoes" element={<ProtectedRoute><Configuracoes /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/gastos-fixos" element={<ProtectedRoute><GastosFixos /></ProtectedRoute>} />
          <Route path="/ajuda" element={<ProtectedRoute><Ajuda /></ProtectedRoute>} />

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
