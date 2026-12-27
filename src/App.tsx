import { lazy, Suspense, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import CookieBanner from "@/components/CookieBanner";
import SiteLayout from "./components/SiteLayout";
import Assessment from "./pages/Assessment";
import { assessment, professionalPaths, showProfiles } from "./lib/pages";
import Archive from "./pages/Archive";
import { archivePath } from "./lib/archive";
import Professional from "./pages/Professional";
import Index from "./pages/Index.tsx";
import Consulenza from "./pages/Consulenza.tsx";
import Login from "./pages/Login.tsx";
import NotFound from "./pages/NotFound.tsx";
import SentenzeCommentate from "./pages/SentenzeCommentate.tsx";
import SentenzaDetail from "./pages/SentenzaDetail.tsx";
import Articoli from "./pages/Articoli.tsx";
import ArticoloDetail from "./pages/ArticoloDetail.tsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.tsx";
import CookiePolicy from "./pages/CookiePolicy.tsx";
import LoStudio from "./pages/LoStudio.tsx";

const Dashboard = lazy(() => import("./pages/Dashboard"));

const App = ({ path, data }: { path: string; data?: unknown }) => {
  const [queryClient] = useState(() => {
    const client = new QueryClient();
    // Keep the server data until React subscribes. A zero gcTime races hydration.
    if (data != null) client.setQueryData(["page", path], data);
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Index />} />
              <Route path={assessment} element={<Assessment />} />
              <Route path={archivePath} element={<Archive />} />
              <Route path="/contatti" element={<Consulenza key="contacts" contacts />} />
              {showProfiles && professionalPaths.map(path =>
                <Route key={path} path={path} element={<Professional path={path} />} />
              )}
              <Route path="/consulenza" element={<Consulenza />} />
              <Route path="/lo-studio" element={<LoStudio />} />
              <Route path="/sentenze-commentate" element={<SentenzeCommentate />} />
              <Route path="/sentenze-commentate/:id" element={<SentenzaDetail />} />
              <Route path="/articoli" element={<Articoli />} />
              <Route path="/articoli/:id" element={<ArticoloDetail />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/cookie-policy" element={<CookiePolicy />} />
            </Route>
            <Route element={<AuthProvider><Outlet /></AuthProvider>}>
              <Route path="/login" element={<Login />} />
              <Route path="/dashboard" element={<Suspense fallback={null}><Dashboard /></Suspense>} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <CookieBanner />
        </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
