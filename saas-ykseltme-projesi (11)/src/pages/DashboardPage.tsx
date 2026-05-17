import { useEffect, useRef, useState } from 'react';
import { TrendingUp, Zap, Activity, Star, ArrowRight, Clock, ChevronRight, MoreVertical } from 'lucide-react';
import { useApp, ScanResult } from '../context/AppContext';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend,
} from 'recharts';

// ─── Score ring SVG ──────────────────────────────────────────────────────────
function ScoreRing({ score, size = 80, theme }: { score: number; size?: number; theme: string }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#00d980' : score >= 60 ? '#eab308' : score >= 40 ? '#f97316' : '#ef4444';
  const isLight = theme === 'light';
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={isLight ? '#e0e0e0' : '#222'} strokeWidth={6} />
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        fill={isLight ? '#000' : '#fff'} fontSize={size * 0.22} fontWeight="bold">
        {score}
      </text>
    </svg>
  );
}

// ─── Scan history card ───────────────────────────────────────────────────────
function ScanCard({ scan, t, theme, lang }: { scan: ScanResult; t: (k: any) => string; theme: string; lang: string }) {
  const isLight = theme === 'light';
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (e.target instanceof Node && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const downloadPdf = () => {
    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${scan.brand} - Analysis</title>
          <style>
            body{font-family:Arial,Helvetica,sans-serif;padding:24px;color:#111827;}
            h1{margin:0 0 8px 0;font-size:22px;}
            .muted{color:#6b7280;font-size:12px;margin-bottom:16px;}
            .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0;}
            .card{border:1px solid #e5e7eb;border-radius:10px;padding:10px;}
            .label{font-size:12px;color:#6b7280;margin-bottom:6px;}
            .val{font-size:18px;font-weight:700;color:#111827;}
            .p{font-size:13px;line-height:1.55;color:#111827;}
            ul{margin:8px 0 0 18px;}
          </style>
        </head>
        <body>
          <h1>${scan.brand}</h1>
          <div class="muted">${new Date(scan.date).toLocaleString()}</div>
          <div class="grid">
            <div class="card"><div class="label">${t('scanner_supply_score')}</div><div class="val">${scan.securityScore}</div></div>
            <div class="card"><div class="label">${t('scanner_fraud_score')}</div><div class="val">${scan.fraudProtectionScore}</div></div>
            <div class="card"><div class="label">${t('scanner_shipping_speed')}</div><div class="val">${scan.shippingSpeedScore}</div></div>
            <div class="card"><div class="label">${t('scanner_sentiment_live')}</div><div class="val">${scan.returnEaseScore}</div></div>
            <div class="card"><div class="label">${t('scanner_overall')}</div><div class="val">${scan.overallScore}</div></div>
            <div class="card"><div class="label">${lang === 'tr' ? 'Güven Puanı' : 'Trust Score'}</div><div class="val">${scan.trustScore}</div></div>
          </div>
          <div class="card">
            <div class="label">${t('scanner_summary')}</div>
            <div class="p">${scan.summary || ''}</div>
          </div>
          ${scan.biggestWeakness ? `<div class="card" style="margin-top:10px;"><div class="label">${lang === 'tr' ? 'En Zayıf Nokta' : 'Biggest Weakness'}</div><div class="p">${scan.biggestWeakness}</div></div>` : ''}
          <div class="grid">
            <div class="card">
              <div class="label">${t('scanner_strengths')}</div>
              <ul>${(scan.strengths || []).map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
            <div class="card">
              <div class="label">${t('scanner_risks')}</div>
              <ul>${(scan.risks || []).map(r => `<li>${r}</li>`).join('')}</ul>
            </div>
          </div>
        </body>
      </html>
    `;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const shareResult = async () => {
    const text = `${scan.brand} • ${t('scanner_overall')}: ${scan.overallScore}\n${scan.summary || ''}`;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const nav = navigator as any;
      if (nav?.share) {
        await nav.share({ title: scan.brand, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      window.alert(lang === 'tr' ? 'Kopyalandı.' : 'Copied.');
    } catch {
      window.alert(lang === 'tr' ? 'Paylaşım başarısız.' : 'Share failed.');
    }
  };

  return (
    <div className="rounded-xl p-4 transition-all" style={{
      backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
      border: `1px solid ${isLight ? '#e0e0e0' : '#1e1e1e'}`,
    }}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{scan.brand}</h4>
          <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
            <Clock size={10} />
            {new Date(scan.date).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-start gap-2">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(v => !v)}
              className="p-1.5 rounded-lg transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <div
                className="absolute right-0 mt-2 w-44 rounded-xl overflow-hidden"
                style={{ backgroundColor: isLight ? '#ffffff' : '#0b0b0b', border: `1px solid ${isLight ? '#e5e7eb' : '#1e1e1e'}`, boxShadow: isLight ? '0 10px 30px rgba(0,0,0,0.12)' : '0 10px 30px rgba(0,0,0,0.45)' }}
              >
                <button
                  className="w-full text-left px-3 py-2 text-sm transition-colors"
                  style={{ color: isLight ? '#111827' : '#ffffff' }}
                  onClick={() => { setMenuOpen(false); downloadPdf(); }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = isLight ? '#f9fafb' : '#111111')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  PDF Olarak İndir
                </button>
                <button
                  className="w-full text-left px-3 py-2 text-sm transition-colors"
                  style={{ color: isLight ? '#111827' : '#ffffff' }}
                  onClick={() => { setMenuOpen(false); shareResult(); }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = isLight ? '#f9fafb' : '#111111')}
                  onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  Sonucu Paylaş
                </button>
              </div>
            )}
          </div>
          <ScoreRing score={scan.overallScore} size={52} theme={theme} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-3">
        {[
          { label: t('dash_supply_chain'), value: scan.securityScore },
          { label: t('dash_fraud'),        value: scan.fraudProtectionScore },
          { label: t('dash_shipping'),     value: scan.shippingSpeedScore },
        ].map(item => (
          <div key={item.label} className="rounded-lg p-2 text-center"
            style={{ backgroundColor: isLight ? '#f5f5f5' : '#1a1a1a' }}>
            <div className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
            <div className="text-sm font-bold"
              style={{ color: 'var(--text-primary)' }}>
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Credits balance module ───────────────────────────────────────────────────
function CreditsModule({ credits, plan, lang, isLight, onBuy }: {
  credits: number; plan: string; lang: string; isLight: boolean; onBuy: () => void;
}) {
  const creditColor = credits === 0 ? '#ef4444' : credits <= 2 ? '#eab308' : '#00d980';
  const pct = Math.min(100, (credits / 5) * 100); // free plan = 5 max

  return (
    <div className="rounded-xl p-5" style={{
      backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
      border: `1px solid ${isLight ? '#e0e0e0' : '#1e1e1e'}`,
    }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Zap size={16} style={{ color: creditColor }} />
          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            {lang === 'tr' ? 'Kredi Bakiyesi' : 'Credit Balance'}
          </span>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full uppercase font-bold"
          style={{ backgroundColor: 'rgba(0,217,128,0.1)', color: '#00d980' }}>
          {plan}
        </span>
      </div>

      {/* Big number */}
      <div className="text-4xl font-black mb-1" style={{ color: creditColor }}>{credits}</div>
      <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
        {lang === 'tr' ? 'kalan analiz kredisi' : 'analysis credits remaining'}
      </p>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full mb-4" style={{ backgroundColor: isLight ? '#e5e7eb' : '#27272a' }}>
        <div className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: creditColor }} />
      </div>

      {credits <= 2 && (
        <button onClick={onBuy}
          className="w-full text-xs font-semibold py-2.5 rounded-xl transition-all hover:opacity-90"
          style={{ backgroundColor: '#00d980', color: '#000' }}>
          {lang === 'tr' ? '+ Kredi Satın Al' : '+ Buy Credits'}
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  Dashboard Page
// ─────────────────────────────────────────────────────────────────────────────
export function DashboardPage() {
  const { t, lang, user, theme, setCurrentPage } = useApp();
  const isLight = theme === 'light';

  if (!user) {
    return (
      <div style={{ backgroundColor: 'var(--bg-base)', minHeight: '100vh', paddingTop: '1.5rem' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {t('nav_dashboard')}
            </h1>
            <p className="mt-1 text-slate-700 dark:text-zinc-400">
              {lang === 'tr'
                ? 'Analiz geçmişini ve raporları görmek için giriş yapın.'
                : 'Log in to view your analysis history and reports.'}
            </p>
          </div>

          <div
            className="rounded-2xl p-10 border"
            style={{
              backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
              borderColor: isLight ? '#e5e7eb' : '#1e1e1e',
            }}
          >
            <p className="text-sm text-slate-700 dark:text-zinc-300 mb-6">
              {lang === 'tr'
                ? 'Giriş yaptıktan sonra tarama geçmişiniz, skorlar ve indirilebilir raporlar burada listelenir.'
                : 'After logging in, your scan history, scores, and downloadable reports will appear here.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setCurrentPage('login')}
                className="bg-green-500 hover:bg-green-400 text-black font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                {t('nav_login')}
              </button>
              <button
                onClick={() => setCurrentPage('scanner')}
                className="border border-zinc-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:opacity-90 font-medium px-6 py-3 rounded-xl text-sm transition-colors"
              >
                {t('nav_scanner')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Data ──────────────────────────────────────────────────────────────────
  const recentScans = user.scanHistory.slice(0, 6);
  const avgScore = recentScans.length > 0
    ? Math.round(recentScans.reduce((s, r) => s + r.overallScore, 0) / recentScans.length)
    : 0;

  // ── Dynamic Radar: top-2 unique brands from history ────────────────────────
  const uniqueScans: ScanResult[] = [];
  const seen = new Set<string>();
  for (const scan of user.scanHistory) {
    if (!seen.has(scan.brand)) {
      seen.add(scan.brand);
      uniqueScans.push(scan);
      if (uniqueScans.length >= 2) break;
    }
  }

  const radarMetrics = [
    { key: 'chart_supply',    getter: (s: ScanResult) => s.securityScore },
    { key: 'chart_fraud',     getter: (s: ScanResult) => s.fraudProtectionScore },
    { key: 'chart_shipping',  getter: (s: ScanResult) => s.shippingSpeedScore },
    { key: 'chart_sentiment', getter: (s: ScanResult) => s.returnEaseScore },
    { key: 'chart_overall',   getter: (s: ScanResult) => s.overallScore },
  ];

  const radarData = radarMetrics.map(m => {
    const row: Record<string, string | number> = { subject: t(m.key as any) };
    uniqueScans.forEach((scan, i) => { row[`brand${i}`] = m.getter(scan); });
    return row;
  });

  const radarColors = ['#00d980', '#3b82f6'];

  // ── Stats ─────────────────────────────────────────────────────────────────
  const stats = [
    { label: t('dash_total_scans'),    value: user.totalScans,       icon: Activity,   color: '#3b82f6',  bgColor: 'rgba(59,130,246,0.1)' },
    { label: t('dash_brands_tracked'), value: user.watchlist.length, icon: Star,       color: '#eab308',  bgColor: 'rgba(234,179,8,0.1)' },
    { label: t('dash_avg_score'),      value: avgScore || '—',       icon: TrendingUp, color: '#00d980',  bgColor: 'rgba(0,217,128,0.1)' },
    { label: t('dash_credits_left'),   value: user.credits,          icon: Zap,        color: '#a855f7',  bgColor: 'rgba(168,85,247,0.1)' },
  ];

  const gridColor = isLight ? '#eeeeee' : '#1e1e1e';
  const tickColor  = isLight ? '#888888' : '#666666';
  const cardStyle: React.CSSProperties = {
    backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
    border: `1px solid ${isLight ? '#e0e0e0' : '#1e1e1e'}`,
    borderRadius: 16,
    padding: '1.5rem',
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-base)', minHeight: '100vh', paddingTop: '1.5rem' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {t('dash_welcome')}
          </h1>
          <p className="mt-1" style={{ color: 'var(--text-muted)' }}>{t('dash_subtitle')}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(stat => (
            <div key={stat.label} style={cardStyle}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                style={{ backgroundColor: stat.bgColor }}>
                <stat.icon size={18} style={{ color: stat.color }} />
              </div>
              <div className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{stat.value}</div>
              <div className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Low credit warnings */}
        {user.credits === 0 && (
          <div className="rounded-xl p-4 mb-6 flex items-center justify-between"
            style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
            <div className="flex items-center gap-2">
              <Zap size={16} style={{ color: '#ef4444' }} />
              <span className="text-sm font-medium" style={{ color: '#ef4444' }}>{t('credits_zero')}</span>
            </div>
            <button onClick={() => setCurrentPage('pricing')}
              className="text-xs text-white px-3 py-1.5 rounded-lg font-medium"
              style={{ backgroundColor: '#ef4444' }}>
              {t('settings_buy_credits')}
            </button>
          </div>
        )}
        {user.credits > 0 && user.credits <= 2 && (
          <div className="rounded-xl p-4 mb-6 flex items-center justify-between"
            style={{ backgroundColor: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.25)' }}>
            <div className="flex items-center gap-2">
              <Zap size={16} style={{ color: '#eab308' }} />
              <span className="text-sm font-medium" style={{ color: '#eab308' }}>{t('credits_low')}</span>
            </div>
            <button onClick={() => setCurrentPage('pricing')}
              className="text-xs text-black px-3 py-1.5 rounded-lg font-semibold"
              style={{ backgroundColor: '#eab308' }}>
              {t('settings_buy_credits')}
            </button>
          </div>
        )}

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">

          {/* Left: Dynamic Radar + Quick Actions */}
          <div className="lg:col-span-2 space-y-5">

            {/* ── Dynamic Radar: real data from last 1-2 brands ── */}
            {uniqueScans.length > 0 ? (
              <div style={cardStyle}>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {lang === 'tr' ? 'Son Analiz Karşılaştırması' : 'Recent Analysis Radar'}
                  </h3>
                  {uniqueScans.length === 1 && (
                    <span className="text-xs px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'rgba(0,217,128,0.1)', color: '#00d980' }}>
                      {uniqueScans[0].brand}
                    </span>
                  )}
                </div>
                {uniqueScans.length >= 2 && (
                  <div className="flex gap-4 mb-2">
                    {uniqueScans.map((s, i) => (
                      <div key={s.brand} className="flex items-center gap-1.5 text-xs"
                        style={{ color: 'var(--text-muted)' }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: radarColors[i] }} />
                        {s.brand}
                      </div>
                    ))}
                  </div>
                )}
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke={gridColor} />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: tickColor, fontSize: 11 }} />
                    {uniqueScans.map((s, i) => (
                      <Radar key={s.brand} name={s.brand}
                        dataKey={`brand${i}`}
                        stroke={radarColors[i]}
                        fill={radarColors[i]}
                        fillOpacity={0.12}
                      />
                    ))}
                    {uniqueScans.length >= 2 && (
                      <Legend wrapperStyle={{ color: 'var(--text-muted)', fontSize: '12px' }} />
                    )}
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              /* No scans yet — clean empty state */
              <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 220 }}>
                <div className="text-center">
                  <Activity size={36} className="mx-auto mb-3" style={{ color: 'var(--text-faint)' }} />
                  <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                    {lang === 'tr' ? 'Henüz analiz yapılmadı' : 'No analyses yet'}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {lang === 'tr' ? 'İlk marka analizini yap, radar otomatik dolacak.' : 'Run your first analysis — radar will populate automatically.'}
                  </p>
                </div>
              </div>
            )}

            {/* Quick actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { page: 'scanner',   label: t('nav_scanner'),   icon: Activity, color: '#00d980' },
                { page: 'battle',    label: t('nav_battle'),    icon: Zap,      color: '#a855f7' },
                { page: 'watchlist', label: t('nav_watchlist'), icon: Star,     color: '#eab308' },
              ].map(a => (
                <button key={a.page} onClick={() => setCurrentPage(a.page)}
                  className="rounded-xl p-4 flex items-center justify-between transition-all group"
                  style={{ backgroundColor: isLight ? '#ffffff' : '#0f0f0f', border: `1px solid ${isLight ? '#e0e0e0' : '#1e1e1e'}` }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = isLight ? '#cccccc' : '#333333')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = isLight ? '#e0e0e0' : '#1e1e1e')}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: a.color, color: '#000000' }}>
                      <a.icon size={15} />
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{a.label}</span>
                  </div>
                  <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Credits Balance + Recent scan score rings */}
          <div className="space-y-5">

            {/* ── Credits Balance Module ── */}
            <CreditsModule
              credits={user.credits}
              plan={user.plan.toUpperCase()}
              lang={lang}
              isLight={isLight}
              onBuy={() => setCurrentPage('pricing')}
            />

            {/* ── Son Analiz Profili: score ring of most recent scan ── */}
            {recentScans[0] && (
              <div style={cardStyle} className="text-center">
                <h3 className="font-semibold mb-1 text-left" style={{ color: 'var(--text-primary)' }}>
                  {t('dash_last_scan_profile')}
                </h3>
                <p className="text-xs mb-3 text-left" style={{ color: 'var(--text-muted)' }}>
                  {recentScans[0].brand}
                </p>
                <div className="flex justify-center mb-2">
                  <ScoreRing score={recentScans[0].overallScore} size={88} theme={theme} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('scanner_overall')}</p>
                <div className="grid grid-cols-2 gap-2 mt-3 text-left">
                  {[
                    { label: lang === 'tr' ? 'Güven' : 'Trust',  value: (recentScans[0] as any).trustScore ?? '—' },
                    { label: t('scanner_sentiment_live'), value: recentScans[0].returnEaseScore },
                  ].map(item => (
                    <div key={item.label} className="rounded-lg p-2"
                      style={{ backgroundColor: isLight ? '#f5f5f5' : '#1a1a1a' }}>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
                      <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>{item.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Scans list */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>{t('dash_recent')}</h3>
            <button onClick={() => setCurrentPage('scanner')}
              className="text-sm flex items-center gap-1 transition-all hover:opacity-80"
              style={{ color: 'var(--accent)' }}>
              {t('scanner_btn')} <ArrowRight size={14} />
            </button>
          </div>
          {recentScans.length === 0 ? (
            <div className="rounded-2xl p-12 text-center" style={{
              backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
              border: `1px solid ${isLight ? '#e0e0e0' : '#1e1e1e'}`,
            }}>
              <Activity size={40} className="mx-auto mb-3" style={{ color: 'var(--text-faint)' }} />
              <p style={{ color: 'var(--text-muted)' }}>{t('dash_no_scans')}</p>
              <button onClick={() => setCurrentPage('scanner')}
                className="mt-4 font-semibold px-6 py-2.5 rounded-xl text-sm transition-all hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)', color: '#000000' }}>
                {t('scanner_btn')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentScans.map(scan => (
                <ScanCard key={scan.id} scan={scan} t={t} theme={theme} lang={lang} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
