"use client";

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import { Button } from "@/components/ui/button";
import Header from './Header';
import InputSection from './InputSection';
import OutputSection from './OutputSection';
import FormatSelector from './FormatSelector';
import StatsPanel from './StatsPanel';
import { parseMultipleProxyLinks } from '@/utils/proxyParser';
import { generateConfig } from '@/utils/configTemplates';
import type { ProxyInfo, ConfigFormat, ConversionResult } from '@/types/proxy';

const ConverterApp = () => {
  const navigate = useNavigate();
  const [proxyLinks, setProxyLinks] = useState<string>('');
  const [selectedFormat, setSelectedFormat] = useState<ConfigFormat>('clash');
  const [singboxVersion, setSingboxVersion] = useState<string>('1.12.0');
  const [parsedProxies, setParsedProxies] = useState<ProxyInfo[]>([]);
  const [conversionResult, setConversionResult] = useState<ConversionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleProxyLinksChange = (links: string) => {
    setProxyLinks(links);

    if (links.trim()) {
      setIsProcessing(true);
      setTimeout(() => {
        try {
          const proxies = parseMultipleProxyLinks(links);
          setParsedProxies(proxies);

          if (proxies.length > 0) {
            const config = generateConfig(proxies, selectedFormat, singboxVersion);
            setConversionResult({
              success: true,
              config,
              proxyCount: proxies.length
            });
          } else {
            setConversionResult({
              success: false,
              error: 'Tidak ada link proxy valid yang ditemukan',
              proxyCount: 0
            });
          }
        } catch (error) {
          setConversionResult({
            success: false,
            error: error instanceof Error ? error.message : 'Terjadi kesalahan tidak dikenal',
            proxyCount: 0
          });
        }
        setIsProcessing(false);
      }, 500);
    } else {
      setParsedProxies([]);
      setConversionResult(null);
    }
  };

  const handleFormatChange = (format: ConfigFormat) => {
    setSelectedFormat(format);

    if (parsedProxies.length > 0) {
      setIsProcessing(true);
      setTimeout(() => {
        try {
          const config = generateConfig(parsedProxies, format, singboxVersion);
          setConversionResult({
            success: true,
            config,
            proxyCount: parsedProxies.length
          });
        } catch (error) {
          setConversionResult({
            success: false,
            error: error instanceof Error ? error.message : 'Terjadi kesalahan tidak dikenal',
            proxyCount: parsedProxies.length
          });
        }
        setIsProcessing(false);
      }, 300);
    }
  };

  const handleSingboxVersionChange = (version: string) => {
    setSingboxVersion(version);

    if (parsedProxies.length > 0 && selectedFormat === 'singbox') {
      setIsProcessing(true);
      setTimeout(() => {
        try {
          const config = generateConfig(parsedProxies, selectedFormat, version);
          setConversionResult({
            success: true,
            config,
            proxyCount: parsedProxies.length
          });
        } catch (error) {
          setConversionResult({
            success: false,
            error: error instanceof Error ? error.message : 'Terjadi kesalahan tidak dikenal',
            proxyCount: parsedProxies.length
          });
        }
        setIsProcessing(false);
      }, 300);
    }
  };

  return (
    <div className="h-dvh bg-slate-950 text-slate-200 flex flex-col overflow-hidden">
      <Header />

      {/* Sticky top bar: title + format selector + stats */}
      <div className="sticky top-16 z-10 bg-slate-950/85 backdrop-blur-md border-b border-slate-800 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center gap-2 flex-wrap">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-900 sm:hidden flex-shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <h1 className="text-sm font-bold flex items-center gap-1.5 flex-shrink-0">
            <RefreshCw className="h-4 w-4 text-indigo-400" />
            <span className="hidden sm:inline">Konverter Config</span>
            <span className="sm:hidden">Konverter</span>
          </h1>

          <span className="text-slate-700 hidden sm:inline">·</span>

          <FormatSelector
            selectedFormat={selectedFormat}
            onFormatChange={handleFormatChange}
            singboxVersion={singboxVersion}
            onSingboxVersionChange={handleSingboxVersionChange}
          />

          <span className="text-slate-700 hidden xl:inline">·</span>

          <div className="hidden xl:block min-w-0">
            <StatsPanel
              proxyCount={parsedProxies.length}
              proxies={parsedProxies}
              isProcessing={isProcessing}
            />
          </div>
        </div>
      </div>

      {/* Mobile/tablet stats row (below sticky bar) */}
      <div className="xl:hidden border-b border-slate-800 bg-slate-900/40 flex-shrink-0">
        <div className="max-w-7xl mx-auto px-3 py-1.5">
          <StatsPanel
            proxyCount={parsedProxies.length}
            proxies={parsedProxies}
            isProcessing={isProcessing}
          />
        </div>
      </div>

      {/* Main content: input + output side by side, fills remaining height */}
      <div className="flex-1 min-h-0 max-w-7xl mx-auto w-full p-3 sm:p-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 h-full">
          <InputSection
            value={proxyLinks}
            onChange={handleProxyLinksChange}
            isProcessing={isProcessing}
          />
          <OutputSection
            result={conversionResult}
            isProcessing={isProcessing}
            selectedFormat={selectedFormat}
          />
        </div>
      </div>
    </div>
  );
};

export default ConverterApp;