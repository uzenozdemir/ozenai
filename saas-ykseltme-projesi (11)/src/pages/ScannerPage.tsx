import { useState, useEffect } from 'react';
import {
  Search, Zap, AlertCircle, CheckCircle, TrendingUp,
  Star, Shield, Plus, X, RotateCcw, RefreshCw, Truck, Undo2,
} from 'lucide-react';
import { useApp, ScanResult } from '../context/AppContext';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { GEMINI_KEY, analyzeBrandWithGemini, friendlyError } from '../services/gemini';
import { readScanCache, writeScanCache } from '../services/scanCache';
import { lookupBrand, entryToScanResult } from '../services/brandDatabase';

// ─────────────────────────────────────────────────────────────────────────────
//  Smart URL Normalizer
//  "nike" → "https://www.nike.com" (try)
//  "nike.com" → "https://nike.com"
//  "https://nike.com" → unchanged
//  Returns { resolvedUrl, brandKey } — brandKey is always clean for DB lookup
// ─────────────────────────────────────────────────────────────────────────────
function normalizeInput(raw: string): { resolvedUrl: string; brandKey: string } {
  const trimmed = raw.trim();

  // Already a full URL
  if (/^https?:\/\//i.test(trimmed)) {
    const brandKey = trimmed
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .split('/')[0]
      .split('.')[0];
    return { resolvedUrl: trimmed, brandKey };
  }

  // Has a dot — treat as domain, add https://
  if (/[\w-]+\.[\w-]+/.test(trimmed)) {
    const brandKey = trimmed
      .replace(/^www\./i, '')
      .split('/')[0]
      .split('.')[0];
    return { resolvedUrl: `https://${trimmed}`, brandKey };
  }

  // Plain word — try as brand name, construct probable URL
  const brandKey = trimmed.toLowerCase().replace(/\s+/g, '');
  return { resolvedUrl: `https://www.${brandKey}.com`, brandKey: trimmed };
}

// ─────────────────────────────────────────────────────────────────────────────
//  FIX: CORS KORUMASI — Kullanıcının URL'sine fetch() YAPILMAZ.
//  Marka adı / URL doğrudan Gemini'ye gönderilir. Gemini kendi eğitim
//  verisiyle analiz yapar. İstemci tarafı web kazıma = CORS hatası.
// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
//  AnimatedScoreBar
// ─────────────────────────────────────────────────────────────────────────────
function AnimatedScoreBar({ label, score, max = 100, isLight }: {
  label: string; score: number; max?: number; isLight: boolean;
}) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth((score / max) * 100), 100);
    return () => clearTimeout(t);
  }, [score, max]);

  const ratio = score / max;
  const color = ratio >= 0.8 ? '#00d980' : ratio >= 0.6 ? '#3b82f6' : ratio >= 0.4 ? '#eab308' : '#ef4444';

  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span style={{ color: isLight ? '#374151' : '#a1a1aa' }}>{label}</span>
        <span style={{ color: isLight ? '#000000' : '#ffffff', fontWeight: 700 }}>{score}</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden"
        style={{ backgroundColor: isLight ? '#e5e7eb' : '#27272a' }}>
        <div className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${width}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  LiveAnalysisPanel — shown when brand is NOT in DB and Gemini is fetching live
// ─────────────────────────────────────────────────────────────────────────────
function LiveAnalysisPanel({ lang, brand }: { lang: string; brand: string }) {
  const [phase, setPhase] = useState(0);
  const isTr = lang === 'tr';

  const phases = isTr
    ? [
        `"${brand}" için güvenlik sinyalleri derleniyor…`,
        'Ödeme ve hesap güvenliği değerlendiriliyor…',
        'Dolandırıcılık ve sahte ürün riskleri taranıyor…',
        'Kargo hızı ve takip tutarlılığı analiz ediliyor…',
        'İade ve para iadesi süreçleri inceleniyor…',
        'Analiz tamamlanıyor ve kaydediliyor…',
      ]
    : [
        `Collecting security signals for "${brand}"…`,
        'Evaluating payment & account safety…',
        'Reviewing fraud & counterfeit risk…',
        'Analyzing shipping speed & tracking consistency…',
        'Reviewing return & refund flow…',
        'Completing analysis and saving…',
      ];

  useEffect(() => {
    const interval = setInterval(() => setPhase(p => (p + 1) % phases.length), 2600);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rounded-2xl p-10 mb-6 text-center"
      style={{
        background: 'linear-gradient(135deg, rgba(59,130,246,0.06), rgba(0,217,128,0.04))',
        border: '1px solid rgba(59,130,246,0.25)',
        backdropFilter: 'blur(14px)',
      }}>
      {/* Dual-color spinner to visually distinguish from regular loading */}
      <div className="relative w-20 h-20 mx-auto mb-6">
        <div className="absolute inset-0 border-4 rounded-full" style={{ borderColor: 'rgba(59,130,246,0.08)' }} />
        <div className="absolute inset-0 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: '#3b82f6', borderRightColor: 'rgba(59,130,246,0.3)', animationDuration: '1.1s' }} />
        <div className="absolute inset-2 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: '#00d980', animationDirection: 'reverse', animationDuration: '0.85s' }} />
        <div className="absolute inset-4 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: 'rgba(59,130,246,0.4)', animationDuration: '0.55s' }} />
      </div>

      {/* Info notice */}
      <div className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full mb-4"
        style={{ backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', color: '#60a5fa' }}>
        <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#60a5fa' }} />
        {isTr ? 'Canlı Analiz Modu' : 'Live Analysis Mode'}
      </div>

      <h3 className="font-bold text-xl mb-2" style={{ color: 'var(--text-primary)' }}>
        {isTr
          ? 'Marka veri tabanımızda bulunamadı'
          : 'Brand not found in our database'}
      </h3>
      <p className="text-sm mb-5 max-w-sm mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {isTr
          ? `Sizin için canlı olarak analiz ediliyor, lütfen bekleyin… Sonuç veri tabanımıza otomatik eklenecek.`
          : `Analyzing live for you, please wait… The result will be automatically added to our database.`}
      </p>

      {/* Cycling phase message */}
      <div className="min-h-[20px] mb-5">
        <p key={phase} className="text-xs animate-pulse" style={{ color: 'var(--text-secondary)' }}>
          {phases[phase]}
        </p>
      </div>

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-2">
        {phases.map((_, i) => (
          <div key={i} className="rounded-full transition-all duration-500"
            style={{
              width: i === phase ? 22 : 7,
              height: 5,
              backgroundColor: i <= phase ? '#3b82f6' : 'rgba(113,113,122,0.35)',
              opacity: i < phase ? 0.35 : 1,
            }} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  SmartLoadingPanel — 7 cycling messages every 2.8s
// ─────────────────────────────────────────────────────────────────────────────
function SmartLoadingPanel({ lang, brand, isRefresh }: {
  lang: string; brand: string; isRefresh?: boolean;
}) {
  const [phase, setPhase] = useState(0);
  const isTr = lang === 'tr';

  const phases = isTr
    ? isRefresh
      ? ['Veriler güncelleniyor…', 'Güncel güvenlik sinyalleri alınıyor…', 'Kargo ve iade bilgileri güncelleniyor…', 'Sonuçlar hazırlanıyor…']
      : [`Gemini analiz yapıyor…`, `"${brand}" için ödeme güvenliği değerlendiriliyor…`, 'Dolandırıcılık riski kontrol ediliyor…', 'Kargo performansı analiz ediliyor…', 'İade süreçleri inceleniyor…', 'Müşteri destek sinyalleri işleniyor…', 'Sonuçlar derleniyor…']
    : isRefresh
      ? ['Refreshing data…', 'Fetching current security signals…', 'Updating shipping & returns signals…', 'Preparing results…']
      : [`Gemini is analyzing…`, `Evaluating payment safety for "${brand}"…`, 'Checking fraud & counterfeit risk…', 'Analyzing shipping performance…', 'Reviewing returns flow…', 'Processing customer support signals…', 'Compiling results…'];

  useEffect(() => {
    const interval = setInterval(() => setPhase(p => (p + 1) % phases.length), 2800);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rounded-2xl p-12 text-center mb-6"
      style={{ background: 'linear-gradient(135deg, rgba(0,217,128,0.05), transparent)', border: '1px solid rgba(0,217,128,0.18)', backdropFilter: 'blur(14px)' }}>
      <div className="relative w-20 h-20 mx-auto mb-6">
        <div className="absolute inset-0 border-4 rounded-full" style={{ borderColor: 'rgba(0,217,128,0.07)' }} />
        <div className="absolute inset-0 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: '#00d980', borderRightColor: 'rgba(0,217,128,0.25)', animationDuration: '1.2s' }} />
        <div className="absolute inset-2 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: 'rgba(52,211,153,0.55)', animationDirection: 'reverse', animationDuration: '0.9s' }} />
        <div className="absolute inset-4 border-4 border-transparent rounded-full animate-spin"
          style={{ borderTopColor: 'rgba(0,217,128,0.35)', animationDuration: '0.6s' }} />
      </div>
      <p className="font-bold text-xl mb-3" style={{ color: '#00d980' }}>
        {isTr ? (isRefresh ? 'Yenileniyor' : 'Analiz Yapılıyor') : (isRefresh ? 'Refreshing' : 'Analyzing')}
      </p>
      <div className="min-h-[22px] mb-6">
        <p key={phase} className="text-sm animate-pulse" style={{ color: 'var(--text-secondary)' }}>
          {phases[phase]}
        </p>
      </div>
      <div className="flex items-center justify-center gap-2">
        {phases.map((_, i) => (
          <div key={i} className="rounded-full transition-all duration-500"
            style={{ width: i === phase ? 22 : 7, height: 5,
              backgroundColor: i <= phase ? '#00d980' : 'rgba(113,113,122,0.35)',
              opacity: i < phase ? 0.35 : 1 }} />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Error Panel
// ─────────────────────────────────────────────────────────────────────────────
function ErrorPanel({ message, onRetry, lang }: {
  message: string; onRetry: () => void; lang: string;
}) {
  const isTr = lang === 'tr';
  return (
    <div className="rounded-2xl p-8 mb-6 text-center"
      style={{ background: 'rgba(234,179,8,0.04)', border: '1px solid rgba(234,179,8,0.22)' }}>
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
        style={{ backgroundColor: 'rgba(234,179,8,0.1)' }}>
        <AlertCircle size={28} className="text-amber-400" />
      </div>
      <h3 className="font-semibold text-lg mb-2" style={{ color: 'var(--text-primary)' }}>
        {isTr ? 'Veri alınamadı' : 'Could not retrieve data'}
      </h3>
      <p className="text-sm leading-relaxed max-w-md mx-auto mb-6" style={{ color: 'var(--text-secondary)' }}>
        {message}
      </p>
      <button onClick={onRetry}
        className="inline-flex items-center gap-2 font-semibold px-6 py-3 rounded-xl text-sm transition-all hover:opacity-90 active:scale-95"
        style={{ backgroundColor: '#00d980', color: '#000' }}>
        <RotateCcw size={15} />
        {isTr ? 'Tekrar Dene' : 'Try Again'}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  GlassCard
// ─────────────────────────────────────────────────────────────────────────────
function GlassCard({ children, className = '', style = {}, glowColor = 'rgba(0,217,128,0.08)' }: {
  children: React.ReactNode; className?: string;
  style?: React.CSSProperties; glowColor?: string;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className={`rounded-2xl transition-all duration-300 ${className}`}
      style={{
        backgroundColor: 'var(--card-bg)',
        border: `1px solid ${hovered ? 'rgba(0,217,128,0.3)' : 'var(--card-border)'}`,
        backdropFilter: 'blur(14px)',
        boxShadow: hovered ? `0 10px 40px ${glowColor}, 0 2px 8px rgba(0,0,0,0.08)` : '0 2px 8px rgba(0,0,0,0.04)',
        transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
        ...style,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Main Page
// ─────────────────────────────────────────────────────────────────────────────
export function ScannerPage() {
  const {
    t, lang, theme, isAuthenticated, user,
    spendCredit, addScanResult, addToWatchlist, setCurrentPage,
  } = useApp();

  const [query, setQuery]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveAnalysis, setIsLiveAnalysis] = useState(false); // brand not in DB, calling Gemini live
  const [result, setResult]         = useState<ScanResult | null>(null);
  const [error, setError]           = useState('');
  const [inputError, setInputError] = useState('');
  const [creditWarning, setCreditWarning] = useState(false);
  const [addedToWatch, setAddedToWatch]   = useState(false);
  const [lastQuery, setLastQuery]         = useState('');

  const isLight = theme === 'light';

  // Pure black/white contrast tokens for light mode
  const txtPrimary = '#000000';  // always max contrast for headings/numbers
  const txtBody    = isLight ? '#111827' : '#e4e4e7';
  const txtMuted   = isLight ? '#4b5563' : '#71717a';
  const inputBg    = isLight ? '#ffffff' : '#0f0f0f';
  const inputBord  = isLight ? '#d1d5db' : '#2a2a2a';
  const txtH1      = isLight ? '#000000' : '#ffffff'; // main heading

  // Log key on mount + pick up auto-search from AnalysisCenter
  useEffect(() => {
    console.log(
      GEMINI_KEY ? '%c[OzScan AI] 🔑 API key active.' : '%c[OzScan AI] ⚠️ No API key!',
      `color:${GEMINI_KEY ? '#22c55e' : '#f59e0b'};font-weight:bold`
    );
    // Auto-search when coming from Analysis Center
    const autoSearch = sessionStorage.getItem('ozscan_autosearch');
    if (autoSearch) {
      sessionStorage.removeItem('ozscan_autosearch');
      setQuery(autoSearch);
      // Only run if authenticated
      if (isAuthenticated && user && user.credits > 0) {
        setTimeout(() => {
          setLoading(true);
          setResult(null);
          executeScan(autoSearch);
        }, 200);
      }
    }
    const prefill = sessionStorage.getItem('ozscan_scanner_prefill');
    if (prefill) {
      sessionStorage.removeItem('ozscan_scanner_prefill');
      setQuery(prefill);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Internal scan runner — DB-first, cache second, AI only on force-refresh ──
  const executeScan = async (raw: string, forceRefresh = false) => {
    setError('');

    // ── STEP 1: Cache lookup (fastest) ────────────────────────────────────────
    if (!forceRefresh) {
      const cached = readScanCache(raw);
      if (cached.status === 'fresh') {
        console.log(`[OzScan AI] ⚡ Cache HIT for "${raw}"`);
        setResult(cached.result); setAddedToWatch(false); setLastQuery(raw);
        setLoading(false); setIsRefreshing(false);
        return;
      }
      if (cached.status === 'stale') {
        setResult(cached.result); setAddedToWatch(false); setLastQuery(raw);
        setLoading(false); setIsRefreshing(true);
        // Fall through to refresh
      }
    }

    // ── STEP 2: Brand database lookup ─────────────────────────────────────────
    const dbEntry = lookupBrand(raw);
    if (dbEntry && !forceRefresh) {
      console.log(`[OzScan AI] 🗄️ DB HIT for "${raw}" → ${dbEntry.brand}`);
      const sr = entryToScanResult(dbEntry, raw);
      writeScanCache(raw, sr);
      spendCredit(); addScanResult(sr);
      setResult(sr); setAddedToWatch(false); setLastQuery(raw);
      setLoading(false); setIsRefreshing(false);
      return;
    }

    // ── STEP 3: Not in DB — call Gemini LIVE, auto-learn and cache the result ──
    //   Shows the special LiveAnalysisPanel during the fetch.
    if (!dbEntry && !forceRefresh) {
      console.log(`[OzScan AI] 🌐 "${raw}" not in DB → calling Gemini live, will auto-cache`);
      setLoading(false);        // hide normal spinner
      setIsLiveAnalysis(true);  // show LiveAnalysisPanel
    }

    // ── STEP 4: AI call — either force-refresh OR live-analysis for unknown brand ─
    try {
      const data = await analyzeBrandWithGemini(raw, lang);
      if (data.notCommercial) {
        setInputError(t('input_not_commercial'));
        setLoading(false); setIsRefreshing(false);
        return;
      }

      const sr: ScanResult = {
        id:               `scan_${Date.now()}`,
        brand:            raw,
        url:              raw.includes('.') ? raw : `${raw.toLowerCase().replace(/\s+/g, '')}.com`,
        date:             new Date().toISOString(),
        securityScore:        data.securityScore ?? 50,
        fraudProtectionScore: data.fraudProtectionScore ?? 50,
        shippingSpeedScore:   data.shippingSpeedScore ?? 50,
        returnEaseScore:      data.returnEaseScore ?? 50,
        trustScore:           data.trustScore ?? 60,
        overallScore:         data.overallScore ?? 50,
        biggestWeakness:      data.biggestWeakness ?? '',
        summary:              data.summary ?? '',
        strengths:            data.strengths ?? [],
        risks:                data.risks ?? [],
      };

      // Write to 30-day cache
      writeScanCache(raw, sr);

      spendCredit();
      addScanResult(sr);
      setResult(sr);
      setAddedToWatch(false);
      setLastQuery(raw);
      console.log('%c[OzScan AI] ✅ Result displayed', 'color:#22c55e;font-weight:bold');
    } catch (err) {
      // Kök hata sebebini konsola açıkça yaz — gizleme
      console.error('API GERÇEK HATA:', err);
      const msg = friendlyError(err, lang);
      // Only show error if we have no cached result to show
      if (!result) setError(msg);
    }

    setLoading(false);
    setIsRefreshing(false);
    setIsLiveAnalysis(false);
  };

  const runScan = async (raw: string, forceRefresh = false) => {
    setLoading(true);
    setIsLiveAnalysis(false);
    if (!forceRefresh) setResult(null);
    await executeScan(raw, forceRefresh);
  };

  // ── Handle form submit ───────────────────────────────────────────────────────
  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = query.trim();
    setInputError(''); setCreditWarning(false); setError('');
    if (!raw) return;

    const isUrl       = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(raw);
    const isBrandName = raw.replace(/\s/g, '').length >= 3 && /[a-zA-ZğüşıöçĞÜŞİÖÇ]{3,}/.test(raw);

    if (!isUrl && !isBrandName) { setInputError(t('input_invalid')); return; }
    if (!isAuthenticated) {
      sessionStorage.setItem('ozscan_login_notice', lang === 'tr' ? 'Lütfen önce giriş yapın.' : 'Please log in first.');
      sessionStorage.setItem('ozscan_post_login_page', 'scanner');
      sessionStorage.setItem('ozscan_scanner_prefill', raw);
      setCurrentPage('login');
      return;
    }
    if (!user || user.credits <= 0) { setCreditWarning(true); return; }

    // Apply smart URL normalization — extract clean brandKey for DB lookup
    const { brandKey } = normalizeInput(raw);
    const searchKey = brandKey.trim().length >= 2 ? brandKey.trim() : raw;
    console.log(`[OzScan AI] 🔀 Input "${raw}" → searchKey "${searchKey}"`);

    await runScan(searchKey);
  };

  const handleRetry   = () => { setError(''); if (lastQuery) runScan(lastQuery, true); };
  const handleRefresh = () => { if (lastQuery) runScan(lastQuery, true); };

  const radarData = result ? [
    { subject: t('chart_supply'),    val: result.securityScore },
    { subject: t('chart_fraud'),     val: result.fraudProtectionScore },
    { subject: t('chart_shipping'),  val: result.shippingSpeedScore },
    { subject: t('chart_sentiment'), val: result.returnEaseScore },
    { subject: t('chart_overall'),   val: result.overallScore },
  ] : [];

  const overallColor = result
    ? result.overallScore >= 80 ? '#00d980' : result.overallScore >= 60 ? '#3b82f6'
    : result.overallScore >= 40 ? '#eab308' : '#ef4444'
    : '';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-base)', paddingTop: 24 }}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">

        {/* ── Header ── */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold" style={{ color: txtH1 }}>{t('scanner_title')}</h1>
          <p className="mt-1" style={{ color: txtMuted }}>{t('scanner_desc')}</p>
        </div>

        {/* ── Search Form ── */}
        <form onSubmit={handleScan} className="mb-6">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: txtMuted }} />
              <input
                value={query}
                onChange={e => { setQuery(e.target.value); if (inputError) setInputError(''); }}
                placeholder={t('scanner_placeholder')}
                className="w-full rounded-xl pl-12 pr-4 py-4 text-base outline-none transition-all placeholder:opacity-40"
                style={{
                  backgroundColor: inputBg,
                  border: `1px solid ${inputError ? '#ef4444' : inputBord}`,
                  color: txtH1,
                  boxShadow: inputError ? '0 0 0 3px rgba(239,68,68,0.1)' : 'none',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="flex items-center gap-2 font-bold px-6 py-4 rounded-xl min-w-[140px] justify-center transition-all hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: '#00d980', color: '#000' }}
            >
              {loading && !isRefreshing
                ? <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />{t('scanner_scanning')}</>
                : <><Zap size={18} />{t('scanner_btn')}</>}
            </button>
          </div>
          <p className="text-xs mt-2 ml-1" style={{ color: txtMuted }}>
            {user ? `${user.credits} ${lang === 'tr' ? 'kredi mevcut' : 'credits'} · ` : ''}
            {t('scanner_cost')}
          </p>
          {inputError && (
            <div className="flex items-center gap-2 mt-3 text-sm rounded-xl px-4 py-3"
              style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#ef4444' }}>
              <AlertCircle size={15} className="flex-shrink-0" />
              {inputError}
            </div>
          )}
        </form>

        {/* ── Credit Warning ── */}
        {creditWarning && (
          <div className="rounded-xl p-4 mb-6 flex items-center justify-between"
            style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
            <div className="flex items-center gap-2">
              <AlertCircle size={16} style={{ color: '#ef4444' }} />
              <span className="text-sm" style={{ color: '#ef4444' }}>{t('scanner_credit_required')}</span>
            </div>
            <button onClick={() => setCurrentPage('pricing')}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg"
              style={{ backgroundColor: '#ef4444', color: '#fff' }}>
              {t('settings_buy_credits')}
            </button>
          </div>
        )}

        {/* ── Error ── */}
        {error && !loading && !isLiveAnalysis && (
          <ErrorPanel message={error} onRetry={handleRetry} lang={lang} />
        )}

        {/* ── Smart refresh banner (stale cache refresh running in background) ── */}
        {isRefreshing && (
          <div className="rounded-xl px-4 py-3 mb-6 flex items-center gap-3"
            style={{ backgroundColor: 'rgba(0,217,128,0.08)', border: '1px solid rgba(0,217,128,0.2)' }}>
            <RefreshCw size={15} className="text-green-400 animate-spin flex-shrink-0" />
            <p className="text-sm" style={{ color: '#00d980' }}>
              {lang === 'tr'
                ? 'Veriler güncelleniyor, en taze raporlar çekiliyor…'
                : 'Refreshing — fetching the latest reports…'}
            </p>
          </div>
        )}

        {/* ── Live Analysis Panel — brand not in DB, Gemini fetching in real-time ── */}
        {isLiveAnalysis && (
          <LiveAnalysisPanel lang={lang} brand={query || '…'} />
        )}

        {/* ── Regular loading (DB/cache lookup in progress) ── */}
        {loading && !result && !isRefreshing && !isLiveAnalysis && (
          <SmartLoadingPanel lang={lang} brand={query || '…'} isRefresh={false} />
        )}
        {loading && isRefreshing && (
          <SmartLoadingPanel lang={lang} brand={query || '…'} isRefresh={true} />
        )}

        {/* ── Results ── */}
        {result && !loading && (
          <div className="space-y-5">

            {/* Header row */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl font-bold" style={{ color: txtH1 }}>
                  {t('scanner_results')} — {result.brand}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {/* Refresh button */}
                <button
                  onClick={handleRefresh}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-all hover:opacity-80"
                  style={{ border: `1px solid ${isLight ? '#d1d5db' : '#3f3f46'}`, color: txtMuted }}
                  title={lang === 'tr' ? 'Veriyi Yenile' : 'Refresh Data'}
                >
                  <RefreshCw size={12} />
                  {lang === 'tr' ? 'Yenile' : 'Refresh'}
                </button>
                {/* Watchlist button */}
                <button
                  onClick={() => { if (result) { addToWatchlist(result.brand); setAddedToWatch(true); } }}
                  disabled={addedToWatch}
                  className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg transition-all disabled:opacity-50 hover:opacity-80"
                  style={{ border: `1px solid ${isLight ? '#d1d5db' : '#3f3f46'}`, color: addedToWatch ? '#00d980' : txtMuted }}
                >
                  {addedToWatch ? <CheckCircle size={14} style={{ color: '#00d980' }} /> : <Plus size={14} />}
                  {addedToWatch ? t('watch_add') + ' ✓' : t('nav_watchlist')}
                </button>
              </div>
            </div>

            {/* Overall score card */}
            <GlassCard style={{ padding: '1.5rem' }}>
              <div className="flex items-center gap-6">
                <div className="text-center flex-shrink-0">
                  <div className="text-5xl font-black" style={{ color: overallColor }}>{result.overallScore}</div>
                  <div className="text-xs mt-1" style={{ color: txtMuted }}>{t('scanner_overall')}</div>
                </div>
                <p className="text-sm leading-relaxed flex-1" style={{ color: txtBody }}>{result.summary}</p>
              </div>
            </GlassCard>

            {/* Score metric cards — 5 metrics in responsive grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {[
                { icon: Shield, label: t('scanner_supply_score'),      value: result.securityScore,        type: 'score' },
                { icon: Shield, label: t('scanner_fraud_score'),       value: result.fraudProtectionScore, type: 'score' },
                { icon: Truck,  label: t('scanner_shipping_speed'),    value: result.shippingSpeedScore,   type: 'score' },
                { icon: Undo2,  label: t('scanner_sentiment_live'), value: result.returnEaseScore,      type: 'score' },
                { icon: Shield, label: lang === 'tr' ? 'Güven Puanı' : 'Trust Score', value: result.trustScore, type: 'trust' },
              ].map(({ icon: Icon, label, value, type }) => {
                const isTrustScore = type === 'trust';
                const trustColor = (value as number) >= 80 ? '#00d980' : (value as number) >= 60 ? '#3b82f6' : (value as number) >= 40 ? '#eab308' : '#ef4444';
                return (
                  <GlassCard key={label} style={{ padding: '1.25rem', textAlign: 'center' }} glowColor={isTrustScore ? `${trustColor}20` : undefined}>
                    <Icon size={20} style={{ color: isTrustScore ? trustColor : '#00d980', margin: '0 auto 8px' }} />
                    <div className="text-3xl font-black mb-1"
                      style={{ color: isTrustScore ? trustColor : txtPrimary }}>
                      {value}
                    </div>
                    <div className="text-xs" style={{ color: txtMuted }}>{label}</div>
                  </GlassCard>
                );
              })}
            </div>

            {/* Biggest Weakness card */}
            {result.biggestWeakness && (
              <GlassCard
                glowColor="rgba(239,68,68,0.12)"
                style={{ padding: '1.25rem', backgroundColor: 'rgba(239,68,68,0.04)', borderColor: 'rgba(239,68,68,0.2)' }}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: 'rgba(239,68,68,0.15)' }}>
                      <AlertCircle size={16} style={{ color: '#ef4444' }} />
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: '#ef4444' }}>
                      {lang === 'tr' ? '⚠️ En Zayıf Nokta' : '⚠️ Biggest Weakness'}
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: txtBody }}>{result.biggestWeakness}</p>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* Radar + Score bars */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <GlassCard style={{ padding: '1.5rem' }}>
                <h3 className="font-semibold mb-4" style={{ color: txtH1 }}>{t('chart_brand_comparison')}</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke={isLight ? '#e0e0e0' : '#27272a'} />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: txtMuted, fontSize: 11 }} />
                    <Radar dataKey="val" stroke="#00d980" fill="#00d980" fillOpacity={0.15} />
                  </RadarChart>
                </ResponsiveContainer>
              </GlassCard>

              <GlassCard style={{ padding: '1.5rem' }}>
                <h3 className="font-semibold mb-4" style={{ color: txtH1 }}>{t('scanner_results')}</h3>
                <div className="space-y-4">
                  <AnimatedScoreBar label={t('scanner_supply_score')}   score={result.securityScore}        isLight={isLight} />
                  <AnimatedScoreBar label={t('scanner_fraud_score')}    score={result.fraudProtectionScore} isLight={isLight} />
                  <AnimatedScoreBar label={t('scanner_shipping_speed')} score={result.shippingSpeedScore}   isLight={isLight} />
                  <AnimatedScoreBar label={t('scanner_sentiment_live')} score={result.returnEaseScore}      isLight={isLight} />
                  <AnimatedScoreBar label={t('scanner_overall')}        score={result.overallScore}     isLight={isLight} />
                </div>
              </GlassCard>
            </div>

            {/* Strengths & Risks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <GlassCard glowColor="rgba(0,217,128,0.12)"
                style={{ padding: '1.5rem', backgroundColor: 'rgba(0,217,128,0.04)', borderColor: 'rgba(0,217,128,0.2)' }}>
                <h3 className="font-semibold flex items-center gap-2 mb-4" style={{ color: '#00d980' }}>
                  <TrendingUp size={16} /> {t('scanner_strengths')}
                </h3>
                <ul className="space-y-2">
                  {result.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm" style={{ color: txtBody }}>
                      <CheckCircle size={14} style={{ color: '#00d980', marginTop: 2, flexShrink: 0 }} />
                      {s}
                    </li>
                  ))}
                </ul>
              </GlassCard>

              <GlassCard glowColor="rgba(239,68,68,0.1)"
                style={{ padding: '1.5rem', backgroundColor: 'rgba(239,68,68,0.04)', borderColor: 'rgba(239,68,68,0.2)' }}>
                <h3 className="font-semibold flex items-center gap-2 mb-4" style={{ color: '#ef4444' }}>
                  <AlertCircle size={16} /> {t('scanner_risks')}
                </h3>
                <ul className="space-y-2">
                  {result.risks.map((r, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm" style={{ color: txtBody }}>
                      <AlertCircle size={14} style={{ color: '#ef4444', marginTop: 2, flexShrink: 0 }} />
                      {r}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </div>

            {/* Navigation footer */}
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setCurrentPage('home')}
                className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg transition-all hover:opacity-80"
                style={{ border: `1px solid var(--card-border)`, color: txtMuted }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(0,217,128,0.4)';
                  (e.currentTarget as HTMLElement).style.color = '#00d980';
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'var(--card-border)';
                  (e.currentTarget as HTMLElement).style.color = txtMuted;
                }}
              >
                <X size={14} />
                {lang === 'tr' ? 'Ana Sayfaya Dön' : 'Back to Home'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
