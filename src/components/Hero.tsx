"use client";

import React from 'react';
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, Zap } from 'lucide-react';

const Hero = () => {
  return (
    <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-100/50 rounded-full blur-3xl" />
        <div className="absolute bottom-[10%] right-[-5%] w-[30%] h-[30%] bg-violet-100/50 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-sm font-medium mb-6">
          <Zap className="h-4 w-4" />
          <span>Update IP Aktif Setiap Hari</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6">
          Akses Internet Tanpa Batas <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
            Dengan Proxy Premium Gratis
          </span>
        </h1>
        
        <p className="max-w-2xl mx-auto text-lg text-slate-600 mb-10 leading-relaxed">
          Hasilkan konfigurasi VLESS, Trojan, dan Clash secara instan. Kami menyediakan IP aktif dengan latensi rendah untuk pengalaman browsing yang lebih baik.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href="#generator">
            <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 h-14 text-lg shadow-lg shadow-indigo-200 transition-all hover:scale-105">
              Mulai Generate
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </a>
          <Button size="lg" variant="outline" className="rounded-full px-8 h-14 text-lg border-slate-200 hover:bg-slate-50 transition-all">
            <ShieldCheck className="mr-2 h-5 w-5 text-emerald-500" />
            100% Aman
          </Button>
        </div>
      </div>
    </section>
  );
};

export default Hero;