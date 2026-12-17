"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Copy, RefreshCw, Check, Globe, Zap, Cpu, ArrowLeft, Settings2, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generateProxyConfig, ProxyGeneratorParams, type DomainMode } from '@/utils/proxyGenerator';
import { subscribeToDomains, fetchDomains, type DomainSet } from '@/utils/domains';
import { showSuccess, showError } from '@/utils/toast';

const INITIAL_PARAMS: ProxyGeneratorParams = {
  format: 'vless',
  tls: 'true',
  country: '',
  limit: '10',
  bug: 'seranggamu.coid',
  wildcard: 'false',
  domain: 'random',
};

const ProxyGenerator = () => {
  const navigate = useNavigate();
  const [params, setParams] = useState<ProxyGeneratorParams>(INITIAL_PARAMS);
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [domains, setDomains] = useState<DomainSet | null>(null);

  // Trigger domain fetch on mount so the dropdown isn't empty when
  // the user lands on /generator directly (e.g. from a deep link).
  useEffect(() => {
    fetchDomains().catch(() => {});
    const unsub = subscribeToDomains(set => setDomains(set));
    return () => {
      unsub();
    };
  }, []);

  // Prefer the active cache; fall back to the full list so the
  // dropdown is never empty while probing.
  const domainOptions = useMemo(() => {
    if (!domains) return [];
    if (domains.active.length > 0) return domains.active;
    return domains.others;
  }, [domains]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const config = await generateProxyConfig(params);
      setResult(config);
      showSuccess("Konfigurasi berhasil dibuat!");
    } catch (error: any) {
      showError(error.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      showSuccess("Berhasil disalin ke clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      showError("Gagal menyalin");
    }
  };

  const handleReset = () => {
    setParams(INITIAL_PARAMS);
  };

  const lineCount = result ? result.split('\n').length : 0;
  const charCount = result.length;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Sticky top bar: title + format + domain + reset + generate */}
      <div className="sticky top-16 z-10 bg-slate-950/85 backdrop-blur-md border-b border-slate-800">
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
            <Cpu className="h-4 w-4 text-indigo-400" />
            <span className="hidden sm:inline">Generator Akun</span>
            <span className="sm:hidden">Generator</span>
          </h1>

          <span className="text-slate-700 hidden sm:inline">·</span>

          {/* Format select */}
          <Select
            value={params.format}
            onValueChange={(v) => setParams({ ...params, format: v })}
          >
            <SelectTrigger className="h-7 text-xs bg-slate-950 border-slate-800 text-slate-200 w-auto px-2.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
              <SelectItem value="vless">VLESS WS</SelectItem>
              <SelectItem value="trojan">Trojan WS</SelectItem>
              <SelectItem value="clash-vless">Clash VLESS</SelectItem>
              <SelectItem value="clash-trojan">Clash Trojan</SelectItem>
            </SelectContent>
          </Select>

          {/* Domain select — truncates long hostnames to keep the
              sticky bar single-line on smaller screens. */}
          <Select
            value={params.domain}
            onValueChange={(v: DomainMode) => setParams({ ...params, domain: v })}
          >
            <SelectTrigger className="h-7 text-xs bg-slate-950 border-slate-800 text-slate-200 w-auto px-2.5 max-w-[180px]">
              <SelectValue placeholder="Domain" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-800 text-slate-200 max-h-[320px]">
              <SelectItem value="random">🎲 Random (default)</SelectItem>
              <SelectItem value="off">⛔ Off</SelectItem>
              {domainOptions.length > 0 && (
                <div className="px-2 py-1.5 mt-1 border-t border-slate-800">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                    {domains?.active && domains.active.length > 0 ? 'Active' : 'All'} ({domainOptions.length})
                  </p>
                </div>
              )}
              {domainOptions.map(host => (
                <SelectItem key={host} value={host} className="font-mono text-xs">
                  {host}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleReset}
            className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800 hidden sm:inline-flex"
            title="Reset to default"
            aria-label="Reset"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            size="sm"
            className="h-7 bg-indigo-600 hover:bg-indigo-700 text-white ml-auto px-2.5 sm:px-3"
          >
            {loading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5 sm:mr-1" />
            )}
            <span className="hidden sm:inline">Generate</span>
          </Button>
        </div>
      </div>

      {/* Main content: params card + result card */}
      <div className="max-w-7xl mx-auto p-3 sm:p-4 w-full flex-1 min-h-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 h-full">
          {/* Compact params card */}
          <Card className="lg:col-span-1 bg-slate-900/40 border-slate-800 h-full flex flex-col">
            <CardHeader className="py-2 px-3 border-b border-slate-800/60 flex-shrink-0">
              <CardTitle className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Settings2 className="h-3.5 w-3.5 text-purple-400" />
                Parameter
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 space-y-3 flex-1 min-h-0 overflow-auto">
              {/* Inputs in 3-col grid (stacks on mobile) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bug Host</Label>
                  <Input
                    value={params.bug}
                    onChange={(e) => setParams({ ...params, bug: e.target.value })}
                    placeholder="seranggamu.coid"
                    className="h-8 text-xs bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Negara (ISO, koma)</Label>
                  <Input
                    value={params.country}
                    onChange={(e) => setParams({ ...params, country: e.target.value })}
                    placeholder="ID,SG,US (kosongkan = semua)"
                    className="h-8 text-xs bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Limit / Negara</Label>
                  <Input
                    type="number"
                    value={params.limit}
                    onChange={(e) => setParams({ ...params, limit: e.target.value })}
                    placeholder="10"
                    className="h-8 text-xs bg-slate-950 border-slate-800 text-slate-200 placeholder:text-slate-600"
                  />
                </div>
              </div>

              {/* Toggles as compact rows */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-md border border-slate-800">
                  <div className="min-w-0 flex-1 pr-2">
                    <Label className="text-xs text-slate-200 cursor-pointer">TLS (Port 443)</Label>
                    <p className="text-[10px] text-slate-500 mt-0.5">Koneksi terenkripsi</p>
                  </div>
                  <Switch
                    checked={params.tls === 'true'}
                    onCheckedChange={(checked) => setParams({ ...params, tls: checked ? 'true' : 'false' })}
                    className="data-[state=checked]:bg-indigo-600 flex-shrink-0"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-md border border-slate-800">
                  <div className="min-w-0 flex-1 pr-2">
                    <Label className="text-xs text-slate-200 cursor-pointer">Wildcard Subdomain</Label>
                    <p className="text-[10px] text-slate-500 mt-0.5">Tambahkan bug ke subdomain</p>
                  </div>
                  <Switch
                    checked={params.wildcard === 'true'}
                    onCheckedChange={(checked) => setParams({ ...params, wildcard: checked ? 'true' : 'false' })}
                    className="data-[state=checked]:bg-indigo-600 flex-shrink-0"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Result card */}
          <Card className="lg:col-span-2 bg-slate-900/40 border-slate-800 h-full flex flex-col">
            <CardHeader className="py-2 px-3 border-b border-slate-800/60 flex-shrink-0">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  Hasil Konfigurasi
                </CardTitle>
                <div className="flex items-center gap-1">
                  {result && (
                    <>
                      <span className="text-[10px] text-slate-500 font-mono hidden md:inline">
                        {lineCount} lines · {charCount} chars
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={copyToClipboard}
                        className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800"
                        title="Copy to clipboard"
                        aria-label="Copy"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0 min-h-0">
              {result ? (
                <Textarea
                  readOnly
                  value={result}
                  className="h-full min-h-[300px] font-mono text-[10px] sm:text-xs bg-slate-950 text-emerald-400 p-3 border-0 resize-none focus-visible:ring-0 rounded-b-xl"
                />
              ) : (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-slate-500 space-y-2 border-2 border-dashed border-slate-800/50 rounded-b-xl p-6">
                  <Globe className="h-10 w-10 opacity-20" />
                  <p className="text-xs">Belum ada konfigurasi yang dibuat.</p>
                  <p className="text-[10px] text-slate-600">Tekan tombol Generate di atas untuk mulai.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProxyGenerator;