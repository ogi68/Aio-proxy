import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

import Index from './pages/Index';
import Header from './components/Header';
import ProxyGenerator from './components/ProxyGenerator';
import ProxyListing from './components/ProxyListing';
import DomainList from './components/DomainList';
import ConverterApp from './components/ConverterApp';
import NotFound from './pages/NotFound';

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <Router>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/list" element={<><Header /><ProxyListing /></>} />
          <Route path="/page/:page" element={<><Header /><ProxyListing /></>} />
          <Route path="/konverter" element={<ConverterApp />} />
          <Route path="/generator" element={<div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col"><Header /><ProxyGenerator /></div>} />
          <Route path="/domains" element={<><Header /><DomainList /></>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;