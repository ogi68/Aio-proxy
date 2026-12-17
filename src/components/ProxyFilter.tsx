"use client";

import React, { useState } from 'react';
import { Search, Globe, Filter, ChevronDown, X, EyeOff, ArrowUpDown, BookmarkPlus, Bookmark, Trash2, Clock } from 'lucide-react';
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFilterPresets, type FilterPreset } from '@/hooks/use-filter-presets';
import { showSuccess } from '@/utils/toast';

export type SortKey = 'latency' | 'country' | 'status' | 'ip';

export interface SortOption {
  key: SortKey;
  label: string;
  direction?: 'asc' | 'desc';
}

interface ProxyFilterProps {
  searchText: string;
  setSearchText: (val: string) => void;
  selectedCountries: string[];
  toggleCountry: (country: string) => void;
  clearCountries: () => void;
  uniqueCountries: string[];
  ipRange: string;
  setIpRange: (val: string) => void;
  hideInactive: boolean;
  setHideInactive: (val: boolean) => void;
  onResetAll: () => void;
  sortKey: SortKey;
  setSortKey: (key: SortKey) => void;
  onLoadPreset?: (preset: FilterPreset) => void;
}

const SORT_OPTIONS: SortOption[] = [
  { key: 'latency', label: 'Latency (low to high)' },
  { key: 'country', label: 'Country (A-Z)' },
  { key: 'status', label: 'Status (active first)' },
  { key: 'ip', label: 'IP address' },
];

const ProxyFilter: React.FC<ProxyFilterProps> = ({
  searchText,
  setSearchText,
  selectedCountries,
  toggleCountry,
  clearCountries,
  uniqueCountries,
  ipRange,
  setIpRange,
  hideInactive,
  setHideInactive,
  onResetAll,
  sortKey,
  setSortKey,
  onLoadPreset,
}) => {
  const hasActiveFilters = searchText || selectedCountries.length > 0 || ipRange;
  const { presets, savePreset, removePreset } = useFilterPresets();
  const [showPresetInput, setShowPresetInput] = useState(false);
  const [presetName, setPresetName] = useState('');

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    const success = savePreset(presetName, {
      searchText,
      selectedCountries,
      ipRange,
      hideInactive,
    });
    if (success) {
      showSuccess(`Saved preset "${presetName}"`);
      setPresetName('');
      setShowPresetInput(false);
    }
  };

  const handleLoadPreset = (preset: FilterPreset) => {
    if (onLoadPreset) onLoadPreset(preset);
    showSuccess(`Loaded preset "${preset.name}"`);
  };

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 mb-8 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-semibold">Proxy Filter</h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
            <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
              <SelectTrigger className="h-8 bg-slate-950 border-slate-800 text-slate-300 text-xs w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-800 text-slate-200">
                {SORT_OPTIONS.map(o => (
                  <SelectItem key={o.key} value={o.key} className="text-xs">
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {presets.length > 0 && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 bg-slate-950 border-slate-800 text-slate-300 text-xs">
                  <Bookmark className="h-3.5 w-3.5 mr-1.5" />
                  Presets ({presets.length})
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-0 bg-slate-900 border-slate-800" align="end">
                <div className="p-2 border-b border-slate-800">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2">Saved filters</p>
                </div>
                <ScrollArea className="max-h-[200px]">
                  <div className="p-1">
                    {presets.map(p => (
                      <div key={p.id} className="group flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-slate-800/50">
                        <button
                          onClick={() => handleLoadPreset(p)}
                          className="flex-1 text-left text-xs text-slate-300 hover:text-white truncate"
                        >
                          {p.name}
                        </button>
                        <button
                          onClick={() => removePreset(p.id)}
                          className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity"
                          title="Delete preset"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </PopoverContent>
            </Popover>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPresetInput(s => !s)}
            className="h-8 bg-slate-950 border-slate-800 text-slate-300 text-xs"
            title="Save current filter as preset"
          >
            <BookmarkPlus className="h-3.5 w-3.5 mr-1.5" />
            Save
          </Button>
        </div>
      </div>

      {showPresetInput && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-slate-950/50 rounded-xl border border-slate-800 animate-in fade-in slide-in-from-top-1">
          <Clock className="h-4 w-4 text-indigo-400 flex-shrink-0" />
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSavePreset()}
            placeholder="Preset name (e.g. 'Singapore + fast')"
            className="flex-1 bg-slate-900 border border-slate-800 rounded-md px-2 py-1 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
            autoFocus
          />
          <Button size="sm" onClick={handleSavePreset} disabled={!presetName.trim()} className="h-7 bg-indigo-600 hover:bg-indigo-700">
            Save
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setShowPresetInput(false); setPresetName(''); }} className="h-7 text-slate-400">
            Cancel
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Text Search */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            Search
            <span className="text-[9px] font-mono text-slate-600 normal-case">(press 's')</span>
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              id="proxy-search-input"
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search IP, country, or ISP..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-sm text-slate-200"
            />
          </div>
        </div>

        {/* Country Filter */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Country</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-between bg-slate-950 border-slate-800 hover:bg-slate-900 h-[42px] rounded-xl text-slate-300">
                <span className="truncate">
                  {selectedCountries.length === 0 
                    ? "All countries" 
                    : `${selectedCountries.length} selected`}
                </span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[240px] p-0 bg-slate-900 border-slate-800" align="start">
              <ScrollArea className="h-[300px] p-4">
                <div className="space-y-3">
                  {uniqueCountries.map((country) => (
                    <div key={country} className="flex items-center space-x-3">
                      <Checkbox 
                        id={`country-${country}`} 
                        checked={selectedCountries.includes(country)}
                        onCheckedChange={() => toggleCountry(country)}
                        className="border-slate-700 data-[state=checked]:bg-indigo-600"
                      />
                      <label 
                        htmlFor={`country-${country}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer text-slate-300"
                      >
                        {country}
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              {selectedCountries.length > 0 && (
                <div className="p-2 border-t border-slate-800">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="w-full text-xs text-red-400 hover:text-red-300 hover:bg-red-400/10"
                    onClick={clearCountries}
                  >
                    Clear selection
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>

        {/* IP Range */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">IP Range</label>
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={ipRange}
              onChange={(e) => setIpRange(e.target.value)}
              placeholder="e.g. 103.151.*"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all text-sm text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Hide Inactive Toggle */}
      <div className="mt-6 flex items-center justify-between p-4 bg-slate-950/50 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
            <EyeOff className="h-4 w-4 text-rose-400" />
          </div>
          <div>
            <Label htmlFor="hide-inactive" className="text-sm font-semibold text-slate-200 cursor-pointer">
              Hide dead proxies
              <span className="ml-2 text-[9px] font-mono text-slate-600 normal-case">(press 'h')</span>
            </Label>
            <p className="text-xs text-slate-500 mt-0.5">
              Only show active ones or ones still being checked.
            </p>
          </div>
        </div>
        <Switch
          id="hide-inactive"
          checked={hideInactive}
          onCheckedChange={setHideInactive}
          className="data-[state=checked]:bg-rose-600"
        />
      </div>

      {/* Active Filters Badges */}
      {hasActiveFilters && (
        <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-slate-800/50">
          {searchText && (
            <Badge variant="secondary" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 px-3 py-1">
              Search: {searchText}
              <X className="ml-2 h-3 w-3 cursor-pointer" onClick={() => setSearchText('')} />
            </Badge>
          )}
          {selectedCountries.map(c => (
            <Badge key={c} variant="secondary" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 px-3 py-1">
              {c}
              <X className="ml-2 h-3 w-3 cursor-pointer" onClick={() => toggleCountry(c)} />
            </Badge>
          ))}
          {ipRange && (
            <Badge variant="secondary" className="bg-orange-500/10 text-orange-400 border-orange-500/20 px-3 py-1">
              IP: {ipRange}
              <X className="ml-2 h-3 w-3 cursor-pointer" onClick={() => setIpRange('')} />
            </Badge>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-xs text-slate-500 hover:text-white"
            onClick={onResetAll}
          >
            Reset all
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProxyFilter;