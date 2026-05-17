// ─────────────────────────────────────────────────────────────────────────────
//  OzScan AI — 30-Day Smart Scan Cache
//  Stores analysis results per brand name in localStorage.
//  Automatically flags stale entries (> 30 days) so the caller can refresh.
// ─────────────────────────────────────────────────────────────────────────────

import type { ScanResult } from '../context/AppContext';

const CACHE_PREFIX  = 'ozscan_cache_v1_';
const TTL_DAYS      = 30;
const TTL_MS        = TTL_DAYS * 24 * 60 * 60 * 1000;

interface CacheEntry {
  result:      ScanResult;
  lastUpdated: number; // Unix timestamp (ms)
}

// ── Normalise brand key (lower-case, trimmed) ─────────────────────────────────
function cacheKey(brand: string): string {
  return CACHE_PREFIX + brand.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_.-]/g, '');
}

// ── Write a result to cache ────────────────────────────────────────────────────
export function writeScanCache(brand: string, result: ScanResult): void {
  try {
    const entry: CacheEntry = { result, lastUpdated: Date.now() };
    localStorage.setItem(cacheKey(brand), JSON.stringify(entry));
    console.log(`[OzScan Cache] ✅ Cached "${brand}" — expires in ${TTL_DAYS} days`);
  } catch (err) {
    console.warn('[OzScan Cache] ⚠️ Write failed (storage full?):', err);
  }
}

// ── Read result from cache ─────────────────────────────────────────────────────
//  Returns:
//    { status: 'fresh',  result }  — valid & up-to-date, skip API call
//    { status: 'stale',  result }  — exists but older than 30 days, refresh needed
//    { status: 'miss' }            — not in cache at all
export type CacheLookup =
  | { status: 'fresh'; result: ScanResult }
  | { status: 'stale'; result: ScanResult }
  | { status: 'miss' };

export function readScanCache(brand: string): CacheLookup {
  try {
    const raw = localStorage.getItem(cacheKey(brand));
    if (!raw) return { status: 'miss' };

    const entry: CacheEntry = JSON.parse(raw);
    const age = Date.now() - entry.lastUpdated;

    if (age > TTL_MS) {
      console.log(`[OzScan Cache] 🕐 "${brand}" is stale (${Math.round(age / 86400000)}d old) — will refresh`);
      return { status: 'stale', result: entry.result };
    }

    const daysLeft = Math.round((TTL_MS - age) / 86400000);
    console.log(`[OzScan Cache] ⚡ HIT for "${brand}" — ${daysLeft}d remaining`);
    return { status: 'fresh', result: entry.result };
  } catch {
    return { status: 'miss' };
  }
}
