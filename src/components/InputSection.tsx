"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Link as LinkIcon, Trash2, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";

interface InputSectionProps {
  value: string;
  onChange: (val: string) => void;
  isProcessing: boolean;
}

const InputSection = ({ value, onChange, isProcessing }: InputSectionProps) => {
  const charCount = value.length;
  const lineCount = value.split('\n').filter(l => l.trim()).length;

  const handleClear = () => {
    onChange('');
  };

  return (
    <Card className="bg-slate-900/40 border-slate-800 h-full flex flex-col">
      <CardHeader className="py-2 px-3 border-b border-slate-800/60 flex-shrink-0">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <LinkIcon className="h-3.5 w-3.5 text-blue-400" />
            <span>Input Links</span>
            {isProcessing && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />}
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
              {lineCount} lines · {charCount} chars
            </span>
            {value && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClear}
                className="h-6 w-6 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                title="Clear all"
                aria-label="Clear all"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0 min-h-0">
        <div className="relative h-full">
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste VLESS / Trojan / SS / VMess links here...&#10;&#10;vless://uuid@host:443?...&#10;trojan://password@host:443?...&#10;ss://method:password@host:port"
            className="h-full min-h-[250px] lg:min-h-0 bg-slate-950 border-0 text-slate-300 font-mono text-xs focus-visible:ring-0 p-3 resize-none rounded-b-xl"
          />
          {isProcessing && (
            <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px] flex items-center justify-center rounded-b-xl pointer-events-none">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/80 rounded-full border border-slate-800 text-xs text-slate-300">
                <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
                <span>Parsing...</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default InputSection;