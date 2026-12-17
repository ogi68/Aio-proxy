"use client";

import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfigFormat } from '../types/proxy';

interface FormatSelectorProps {
  selectedFormat: ConfigFormat;
  onFormatChange: (format: ConfigFormat) => void;
  singboxVersion: string;
  onSingboxVersionChange: (version: string) => void;
}

const FormatSelector = ({
  selectedFormat,
  onFormatChange,
  singboxVersion,
  onSingboxVersionChange
}: FormatSelectorProps) => {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Select value={selectedFormat} onValueChange={(v) => onFormatChange(v as ConfigFormat)}>
        <SelectTrigger className="h-7 text-xs bg-slate-950 border-slate-800 text-slate-200 w-auto px-2.5">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
          <SelectItem value="clash">Clash / Clash Meta</SelectItem>
          <SelectItem value="singbox">Sing-box</SelectItem>
          <SelectItem value="v2ray">V2Ray / Xray</SelectItem>
          <SelectItem value="surfboard">Surfboard</SelectItem>
        </SelectContent>
      </Select>

      {selectedFormat === 'singbox' && (
        <Select value={singboxVersion} onValueChange={onSingboxVersionChange}>
          <SelectTrigger className="h-7 text-xs bg-slate-950 border-slate-800 text-slate-200 w-auto px-2.5">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
            <SelectItem value="1.12.0">v1.12.x</SelectItem>
            <SelectItem value="1.11.0">v1.11.x</SelectItem>
            <SelectItem value="1.10.0">v1.10.x</SelectItem>
          </SelectContent>
        </Select>
      )}
    </div>
  );
};

export default FormatSelector;