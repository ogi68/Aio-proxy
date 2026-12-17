import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  ArrowRight,
  Ban,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import type { ProbeStatus } from '@/utils/domains';

/**
 * Visual + textual metadata for every ProbeStatus the UI knows about.
 *
 * Single source of truth — both the row badges and the stats-bar pills
 * pull from this map. Adding a new status means adding one entry here
 * + extending ProbeStatus in utils/domains.ts.
 */
export interface StatusMetaEntry {
  label: string;
  /** Pill / chip background + border + text (for stats bar & filter chips). */
  color: string;
  /** Badge variant for row-level status indicator. */
  badge: string;
  /** Dot color (status dot + bullet on left of row). */
  dot: string;
  /** Icon shown inside the row badge. */
  icon: LucideIcon;
  /** Long-form description used in tooltips. */
  description: string;
  /** Sort priority — lower = surfaces earlier. */
  order: number;
}

export const STATUS_META: Record<ProbeStatus, StatusMetaEntry> = {
  active: {
    label: 'Active',
    color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
    description: 'Aman dipakai sebagai SNI / bug host.',
    order: 0,
  },
  limited: {
    label: 'Limited',
    color: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-500',
    icon: AlertTriangle,
    description: 'Cloudflare rate-limited (1015/1021/1027). Jangan dipakai.',
    order: 1,
  },
  blocked: {
    label: 'Blocked',
    color: 'bg-rose-500/10 border-rose-500/30 text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-500',
    icon: Ban,
    description: 'Cloudflare access denied (10xx). CDN akan reject kita juga.',
    order: 2,
  },
  redirect: {
    label: 'Redirect',
    color: 'bg-orange-500/10 border-orange-500/30 text-orange-300',
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    dot: 'bg-orange-500',
    icon: ArrowRight,
    description: 'Domain 301/302 ke host lain. Target gak stabil sebagai SNI.',
    order: 3,
  },
  timeout: {
    label: 'Timeout',
    color: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-300',
    badge: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    dot: 'bg-yellow-500',
    icon: Clock,
    description: 'Probe lewat dari 8 detik. Domain kemungkinan lambat/mati.',
    order: 4,
  },
  error: {
    label: 'Error',
    color: 'bg-rose-500/10 border-rose-500/30 text-rose-300',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-500',
    icon: XCircle,
    description: '5xx atau worker error. Server lagi bermasalah.',
    order: 5,
  },
  inactive: {
    label: 'Inactive',
    color: 'bg-slate-500/10 border-slate-700/50 text-slate-400',
    badge: 'bg-slate-700/40 text-slate-400 border-slate-700',
    dot: 'bg-slate-500',
    icon: XCircle,
    description: 'Origin mengembalikan 4xx (non-Cloudflare).',
    order: 6,
  },
  unknown: {
    label: 'Unknown',
    color: 'bg-slate-500/10 border-slate-700/50 text-slate-400',
    badge: 'bg-slate-700/40 text-slate-400 border-slate-700',
    dot: 'bg-slate-600',
    icon: HelpCircle,
    description: 'Probe belum selesai, di-disable, atau host baru.',
    order: 7,
  },
};

/** Ordered list for rendering. */
export const VISIBLE_STATUSES: ProbeStatus[] = [
  'active',
  'limited',
  'blocked',
  'redirect',
  'timeout',
  'error',
  'inactive',
  'unknown',
];

/** Per-status hint shown inside the Quick Generate popover when not active. */
export const STATUS_HINTS: Partial<Record<ProbeStatus, string>> = {
  limited: '⚠️ Cloudflare rate-limited. Config tetap dibuat, kemungkinan gagal.',
  blocked: '🛑 Access denied. Hampir pasti gagal dipakai.',
  redirect: '↪️ Domain redirect. SNI mungkin gak match.',
  timeout: '⏱️ Timeout. Coba lagi nanti.',
  error: '❌ Server error. Config tetap dibuat.',
  inactive: '❌ Origin 4xx. Origin menolak request.',
  unknown: '❓ Status belum jelas. Hasil tidak dijamin.',
};

/** Status-specific advice appended to the row-badge tooltip. */
export const STATUS_TIPS: Partial<Record<ProbeStatus, string>> = {
  limited: '💡 Coba lagi setelah rate-limit habis (Retry-After).',
  blocked: '💡 Domain ini akan reject kita juga. Cari alternatif.',
  redirect: '💡 Cek header Location untuk lihat target asli.',
};

/** All probe protocols supported by the Quick Generate UI. */
export const PROTOCOLS = [
  { id: 'vmess', name: 'VMess', color: 'from-purple-500 to-pink-500' },
  { id: 'vless', name: 'VLess', color: 'from-blue-500 to-cyan-500' },
  { id: 'trojan', name: 'Trojan', color: 'from-red-500 to-orange-500' },
  { id: 'ss', name: 'SS', color: 'from-emerald-500 to-teal-500' },
] as const;

export type ProtocolId = (typeof PROTOCOLS)[number]['id'];