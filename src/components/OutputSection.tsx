"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Copy, Check, Download, FileCode, AlertCircle, Loader2 } from 'lucide-react';
import { ConversionResult, ConfigFormat } from '../types/proxy';
import { showSuccess, showError } from '@/utils/toast';

interface OutputSectionProps {
  result: ConversionResult | null;
  isProcessing: boolean;
  selectedFormat: ConfigFormat;
}

const FORMAT_EXTENSIONS: Record<ConfigFormat, { ext: string; mime: string }> = {
  clash: { ext: 'yaml', mime: 'text/yaml' },
  singbox: { ext: 'json', mime: 'application/json' },
  v2ray: { ext: 'json', mime: 'application/json' },
  surfboard: { ext: 'conf', mime: 'text/plain' }
};

const OutputSection = ({ result, isProcessing, selectedFormat }: OutputSectionProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!result?.config) return;
    try {
      await navigator.clipboard.writeText(result.config);
      setCopied(true);
      showSuccess("Config copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      showError("Gagal menyalin ke clipboard");
    }
  };

  const handleDownload = () => {
    if (!result?.config) return;

    const { ext, mime } = FORMAT_EXTENSIONS[selectedFormat] ?? { ext: 'txt', mime: 'text/plain' };
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `proxy-config-${selectedFormat}-${timestamp}.${ext}`;

    const blob = new Blob([result.config], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showSuccess(`Downloaded ${filename}`);
  };

  const lineCount = result?.config ? result.config.split('\n').length : 0;
  const charCount = result?.config?.length || 0;

  return (
    <Card className="bg-slate-900/40 border-slate-800 h-full flex flex-col">
      <CardHeader className="py-2 px-3 border-b border-slate-800/60 flex-shrink-0">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <FileCode className="h-3.5 w-3.5 text-emerald-400" />
            <span>Output ({selectedFormat.toUpperCase()})</span>
            {isProcessing && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />}
          </CardTitle>
          <div className="flex items-center gap-1">
            {result?.success && (
              <>
                <span className="text-[10px] text-slate-500 font-mono hidden md:inline">
                  {lineCount} lines · {charCount} chars
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800"
                  title="Copy to clipboard"
                  aria-label="Copy"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleDownload}
                  className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800"
                  title="Download"
                  aria-label="Download"
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 min-h-0">
        {result?.success ? (
          <Textarea
            readOnly
            value={result.config}
            className="h-full min-h-[250px] lg:min-h-0 bg-slate-950 text-emerald-400 font-mono text-xs p-3 border-0 resize-none focus-visible:ring-0 rounded-b-xl"
          />
        ) : result?.error ? (
          <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-rose-400 bg-rose-500/5 border-2 border-dashed border-rose-500/20 rounded-b-xl p-6 text-center gap-2">
            <AlertCircle className="h-8 w-8 opacity-50" />
            <p className="text-xs">{result.error}</p>
          </div>
        ) : (
          <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-slate-500 space-y-2 border-2 border-dashed border-slate-800/50 rounded-b-xl p-6">
            {isProcessing ? (
              <>
                <Loader2 className="h-8 w-8 animate-spin opacity-50" />
                <p className="text-xs">Memproses...</p>
              </>
            ) : (
              <>
                <FileCode className="h-10 w-10 opacity-20" />
                <p className="text-xs">Paste links to generate configuration</p>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OutputSection;