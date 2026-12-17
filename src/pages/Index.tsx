"use client";

import React from 'react';
import Header from '@/components/Header';
import ProxyListing from '@/components/ProxyListing';
import Footer from '@/components/Footer';

const Index = () => {
  return (
    <div className="min-h-screen bg-slate-950 selection:bg-indigo-500/30 selection:text-white">
      <Header />
      <main>
        <ProxyListing />
      </main>
      <Footer />
    </div>
  );
};

export default Index;