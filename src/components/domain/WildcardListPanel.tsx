"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  Globe,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { showSuccess, showError } from '@/utils/toast';
import { LIST_WILDCARD_URL, RETRY_POLICY } from '@/constants/config';

interface ParsedList {
  /** Raw string from JSON (could be array, string, or number). */
  hosts: string[];
  /** Did the JSON have a `listwildcard` top-level array? */
  matchedKey: 'listwildcard' | 'array' | 'fallback';
}

/**
 * Parse the upstream JSON. Supported shapes:
 *  - { "listwildcard": ["a.com", "b.com"] }   ← canonical
 *  - { "hosts": [...], "wildcards": [...], ... }   ← alternative
 *  - ["a.com", "b.com"]   ← bare array
 *  - "a.com\nb.com"   ← newline-separated (string)
 */
function parseWildcardJson(text: string): ParsedList {
  const trimmed = text.trim();
  if (!trimmed) return { hosts: [], matchedKey: 'fallback' };

  // 1. Try JSON
  try {
    const parsed = JSON.parse(trimmed);

    // 1a. { listwildcard: [...] }   ← the documented shape
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      for (const key of ['listwildcard', 'wildcards', 'hosts', 'data']) {
        const value = obj[key];
        if (Array.isArray(value)) {
          return {
            hosts: value
              .filter((v): v is string => typeof v === 'string')
              .map((s) => s.trim())
              .filter(Boolean),
            matchedKey: key === 'listwildcard' ? 'listwildcard' : 'fallback',
          };
        }
      }
      // 1b. Object where values are arrays → use keys
      const fromKeys: string[] = [];
      for (const [k, v] of Object.entries(obj)) {
        if (Array.isArray(v) && v.length > 0) {
          fromKeys.push(k);
        }
      }
      if (fromKeys.length > 0) {
        return { hosts: fromKeys, matchedKey: 'fallback' };
      }
    }

    // 1c. Bare array
    if (Array.isArray(parsed)) {
      return {
        hosts: parsed
          .filter((v): v is string => typeof v === 'string')
          .map((s) => s.trim())
          .filter(Boolean),
        matchedKey: 'array',
      };
    }
  } catch {
    // 2. Not JSON → try newline-separated
    const hosts = trimmed
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (hosts.length > 0) {
      return { hosts, matchedKey: 'fallback' };
    }
  }

  return { hosts: [], matchedKey: 'fallback' };
}

/**
 * Panel List Wildcard. Designed to live inside the DomainList page as
 * a tab — no internal navigation, no back button. The parent owns
 * the "Domains | List Wildcard" toggle.
 */
const WildcardListPanel: React.FC = () => {
  const [hosts, setHosts] = useState<string[]>([]);
  const [matchedKey, setMatchedKey] = useState<ParsedList['matchedKey']>('fallback');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number>(0);
  const [copiedHost, setCopiedHost] = useState<string | null>(null);

  const fetchList = async () => {
    setLoading(true);
    setError(null);
    try {
      let lastErr: Error | null = null;
      let text: string | null = null;
      for (let attempt = 0; attempt <= RETRY_POLICY.MAX_RETRIES; attempt++) {
        try {
          const res = await fetch(LIST_WILDCARD_URL, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status} from ${LIST_WILDCARD_URL}`);
          text = await res.text();
          break;
        } catch (err) {
          lastErr = err instanceof Error ? err : new Error(String(err));
          if (attempt >= RETRY_POLICY.MAX_RETRIES) break;
          const delay = RETRY_POLICY.DELAYS_MS[attempt] ?? RETRY_POLICY.DELAYS_MS[RETRY_POLICY.DELAYS_MS.length - 1];
          await new Promise((r) => setTimeout(r, delay));
        }
      }
      if (text === null) throw lastErr ?? new Error('Gagal memuat list wildcard');
      const parsed = parseWildcardJson(text);
      setHosts(parsed.hosts);
      setMatchedKey(parsed.matchedKey);
      setFetchedAt(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      showError('Gagal memuat list wildcard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return hosts;
    return hosts.filter((h) => h.toLowerCase().includes(q));
  }, [hosts, search]);

  const handleCopy = async (host: string) => {
    try {
      await navigator.clipboard.writeText(host);
      setCopiedHost(host);
      showSuccess(`Disalin: ${host}`);
      setTimeout(() => setCopiedHost((cur) => (cur === host ? null : cur)), 1500);
    } catch {
      showError('Gagal menyalin');
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* ── Usage note (the headline request from the user) ───── */}
      <div className="mb-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 sm:p-4">
        <div className="flex items-start gap-2.5">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <Info className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold text-cyan-300 mb-1.5">
              📌 Cara Menggunakan:
            </p>
            <ul className="text-xs text-slate-300 space-y-1.5 list-none">
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 flex-shrink-0 mt-0.5">•</span>
                <span>Tambahkan wildcard ke domain.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-400 flex-shrink-0 mt-0.5">•</span>
                <span>
                  Contoh:{' '}
                  <code className="bg-slate-950 border border-cyan-500/30 px-1.5 py-0.5 rounded text-[11px] font-mono text-cyan-300">
                    support.wildcard.us
                  </code>{' '}
                  menjadi{' '}
                  <code className="bg-slate-950 border border-cyan-500/30 px-1.5 py-0.5 rounded text-[11px] font-mono text-emerald-300">
                    support.wildcard.us.aio.example.com
                  </code>
                  .
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── Sub-header: fetched-at + refresh ──────────────────── */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {fetchedAt > 0 && (
            <span className="text-[10px] text-slate-500">
              Dimuat {new Date(fetchedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchList}
          disabled={loading}
          className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white h-8 px-2.5 text-xs flex-shrink-0"
          title="Refresh list"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline ml-1.5">Refresh</span>
        </Button>
      </div>

      {/* ── Stats bar ────────────────────────────────────────── */}
      <div className="mb-2.5 flex flex-wrap items-center gap-1.5 px-2.5 py-2 bg-slate-900/40 border border-slate-800 rounded-xl">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mr-1 hidden sm:inline">
          Stats:
        </span>
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border bg-cyan-500/10 border-cyan-500/30 text-cyan-300 text-[10px] font-bold">
          <Globe className="h-2.5 w-2.5" />
          <span>Host</span>
          <span className="font-mono">{hosts.length}</span>
        </span>
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border bg-slate-800/40 border-slate-700 text-slate-400 text-[10px] font-bold">
          <span>Format</span>
          <span className="font-mono">{matchedKey}</span>
        </span>
        <span className="ml-auto text-[10px] text-slate-500 whitespace-nowrap flex-shrink-0">
          {filtered.length}/{hosts.length}
        </span>
      </div>

      {/* ── Search bar ───────────────────────────────────────── */}
      <div className="mb-2.5 bg-slate-950/85 backdrop-blur-md border border-slate-800 rounded-xl">
        <div className="grid grid-cols-[1fr_auto] gap-1.5 p-1.5">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari hostname…"
              className="pl-8 h-8 text-xs bg-slate-950 border-slate-800 text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* ── List ─────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 bg-slate-900/40 border border-slate-800 rounded-xl backdrop-blur-sm overflow-hidden flex flex-col">
        {loading && hosts.length === 0 ? (
          <div className="p-8 flex flex-col items-center justify-center text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-500/60 mb-2" />
            <p className="text-sm">Memuat list wildcard…</p>
          </div>
        ) : error && hosts.length === 0 ? (
          <div className="p-8 text-center">
            <Info className="h-10 w-10 text-rose-500/60 mx-auto mb-2" />
            <p className="text-rose-300 text-sm mb-3">{error.message}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchList}
              className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Coba lagi
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <Sparkles className="h-10 w-10 text-slate-800 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">
              {hosts.length === 0
                ? 'List wildcard masih kosong.'
                : 'Tidak ada host yang cocok dengan pencarian.'}
            </p>
          </div>
        ) : (
          <ScrollArea className="flex-1 min-h-0">
            <ul className="divide-y divide-slate-800/60">
              {filtered.map((host) => {
                const isCopied = copiedHost === host;
                return (
                  <li
                    key={host}
                    className="group px-3 sm:px-4 py-2 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Sparkles className="h-3.5 w-3.5 text-cyan-400 flex-shrink-0" />

                      <code className="flex-1 min-w-0 font-mono text-xs sm:text-sm text-slate-200 truncate">
                        {host}
                      </code>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopy(host)}
                        className="h-7 w-7 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 opacity-70 group-hover:opacity-100 transition-opacity"
                        title="Copy hostname"
                        aria-label={`Copy ${host}`}
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        )}
      </div>

      {/* ── Compact footer ─────────────────────────────────────── */}
      <div className="mt-2 pt-2 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[10px] text-slate-500">
        <span className="text-slate-600">{hosts.length} host</span>
      </div>
    </div>
  );
};

export default WildcardListPanel;