import { useCallback, useEffect, useState } from 'react';

export interface FilterPreset {
  id: string;
  name: string;
  searchText: string;
  selectedCountries: string[];
  ipRange: string;
  hideInactive: boolean;
  createdAt: number;
}

const STORAGE_KEY = 'proxy-filter-presets-v1';
const MAX_PRESETS = 8;

function loadFromStorage(): FilterPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveToStorage(presets: FilterPreset[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // ignore quota errors
  }
}

export function useFilterPresets() {
  const [presets, setPresets] = useState<FilterPreset[]>(() => loadFromStorage());

  useEffect(() => {
    saveToStorage(presets);
  }, [presets]);

  const savePreset = useCallback(
    (name: string, state: Omit<FilterPreset, 'id' | 'name' | 'createdAt'>) => {
      const trimmedName = name.trim();
      if (!trimmedName) return false;
      const preset: FilterPreset = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: trimmedName,
        createdAt: Date.now(),
        ...state,
      };
      setPresets(prev => [preset, ...prev].slice(0, MAX_PRESETS));
      return true;
    },
    []
  );

  const removePreset = useCallback((id: string) => {
    setPresets(prev => prev.filter(p => p.id !== id));
  }, []);

  const clearPresets = useCallback(() => setPresets([]), []);

  return { presets, savePreset, removePreset, clearPresets };
}