import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import PersonaLibrary from "./pages/PersonaLibrary";
import PersonaDetail from "./pages/PersonaDetail";
import AnalyzeProfile from "./pages/AnalyzeProfile";
import MatchResults from "./pages/MatchResults";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/persona-library" element={<PersonaLibrary />} />
            <Route path="/persona/:id" element={<PersonaDetail />} />
            <Route path="/analyze-profile" element={<AnalyzeProfile />} />
            <Route path="/match-results" element={<MatchResults />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
