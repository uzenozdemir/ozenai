import { useState, useEffect } from 'react';
import {
  Search, GitCompare, Star, FileText, Settings, LogOut,
  Zap, ChevronDown, ChevronUp, History, Globe, Sun, Moon,
  Home, Tag,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

// ── Grade color ───────────────────────────────────────────────────────────────
function scoreToGrade(score: number) {
  return score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'F';
}

function gradeColor(g: string) {
  return g === 'A' ? '#00d980' : g === 'B' ? '#3b82f6' : g === 'C' ? '#eab308' : g === 'D' ? '#f97316' : '#ef4444';
}

// ─────────────────────────────────────────────────────────────────────────────
//  Raw SVG X icon — no icon library dependency
// ─────────────────────────────────────────────────────────────────────────────
function IconClose({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24"
      fill="none" stroke={color} strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  SidebarProps
// ─────────────────────────────────────────────────────────────────────────────
interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Sidebar Component
//
//  ANIMATION (Requirement 3):
//    transform: translate-x-0 ↔ -translate-x-full
//    Duration: 0.5s (500ms)
//    Easing: cubic-bezier(0.4, 0, 0.2, 1) — Material Design "standard"
//    will-change: transform → GPU-composited = buttery smooth
//
//  THEME (Requirement 4):
//    Dark:  bg-[#111827], text-white, text-gray-300, borders rgba(255,255,255,0.06)
//    Light: bg-[#F3F4F6], text-black/gray-900, borders rgba(0,0,0,0.08)
// ─────────────────────────────────────────────────────────────────────────────
export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const { lang, setLang, user, logout, setCurrentPage, currentPage, theme, toggleTheme } = useApp();
  const [historyOpen, setHistoryOpen] = useState(true);

  const isDark = theme !== 'light';
  const scanHistory = user?.scanHistory.slice(0, 8) ?? [];

  // Sync CSS variable for any legacy consumers
  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-width', isOpen ? '256px' : '0px');
  }, [isOpen]);

  // ── Theme-aware color tokens (Requirement 4) ─────────────────────────────
  const colors = {
    bg:           isDark ? '#111827'                       : '#F3F4F6',
    border:       isDark ? 'rgba(255,255,255,0.06)'        : 'rgba(0,0,0,0.08)',
    textPrimary:  isDark ? '#ffffff'                       : '#111827',
    textSecondary:isDark ? '#d1d5db'                       : '#374151',
    textMuted:    isDark ? '#6b7280'                       : '#9ca3af',
    textFaint:    isDark ? '#374151'                       : '#d1d5db',
    hoverBg:      isDark ? 'rgba(255,255,255,0.05)'        : 'rgba(0,0,0,0.05)',
    activeBg:     isDark ? 'rgba(0,217,128,0.08)'          : 'rgba(0,168,100,0.08)',
    iconInactive: isDark ? '#6b7280'                       : '#9ca3af',
    closeBtn:     isDark ? '#6b7280'                       : '#9ca3af',
    closeBtnHover:isDark ? '#ffffff'                       : '#111827',
    utilBtn:      isDark ? 'rgba(255,255,255,0.04)'        : 'rgba(0,0,0,0.04)',
    userRow:      isDark ? 'rgba(255,255,255,0.04)'        : 'rgba(0,0,0,0.04)',
  };

  // Nav items
  const navItems = [
    { key: 'home',      icon: Home,       labelTr: 'Ana Ekran',      labelEn: 'Home' },
    { key: 'scanner',   icon: Search,     labelTr: 'Canlı Tarayıcı', labelEn: 'Live Scanner' },
    { key: 'battle',    icon: GitCompare, labelTr: 'Karşılaştırma',  labelEn: 'Battle Mode' },
    { key: 'watchlist', icon: Star,       labelTr: 'Takip Listesi',  labelEn: 'Watchlist' },
    { key: 'dashboard', icon: FileText,   labelTr: 'Raporlar',       labelEn: 'Reports' },
    { key: 'pricing',   icon: Tag,        labelTr: 'Planlar',        labelEn: 'Pricing' },
  ];

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-50 w-64 flex flex-col select-none
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
      style={{
        backgroundColor: colors.bg,
        borderRight: `1px solid ${colors.border}`,
        // ── PREMIUM 0.5s ANIMATION (Requirement 3) ──────────────────────────
        transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
        willChange: 'transform',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* ── HEADER: Logo + X (close) button ── */}
      {/*
          The X button lives INSIDE the sidebar.
          When sidebar slides off-screen (-translate-x-full),
          this button disappears WITH it — creating the dual-button illusion.
          (Requirement 2)
      */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-4 py-[18px]"
        style={{ borderBottom: `1px solid ${colors.border}` }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <img
              src="/ozscan-logo.png"
              alt="OzScan AI"
              className="w-9 h-9 rounded-xl object-contain"
              onError={e => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const fb = e.currentTarget.nextElementSibling as HTMLElement | null;
                if (fb) fb.style.display = 'flex';
              }}
            />
            {/* SVG fallback */}
            <div
              className="w-9 h-9 rounded-xl items-center justify-center"
              style={{ display: 'none', backgroundColor: isDark ? '#0a0a0a' : '#e5e7eb' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="8" stroke="#00d980" strokeWidth="1.5" strokeOpacity="0.5" />
                <circle cx="12" cy="12" r="4" stroke="#00d980" strokeWidth="1.5" strokeOpacity="0.85" />
                <circle cx="12" cy="12" r="2" fill="#00d980" />
              </svg>
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          </div>
          <div className="flex flex-col leading-none">
            <span
              className="font-semibold text-[15px] tracking-tight"
              style={{ color: colors.textPrimary }}
            >
              OzScan<span className="text-green-400">AI</span>
            </span>
            <span
              className="text-[9px] font-medium tracking-[0.18em] uppercase mt-0.5"
              style={{ color: colors.textMuted }}
            >
              Intelligence
            </span>
          </div>
        </div>

        {/* ── X Close button (raw SVG, no lucide) ── */}
        <button
          onClick={onToggle}
          aria-label="Menüyü kapat"
          title="Menüyü kapat"
          className="p-1.5 rounded-lg transition-all duration-200 hover:scale-110 active:scale-95"
          style={{ color: colors.closeBtn }}
          onMouseEnter={e => (e.currentTarget.style.color = colors.closeBtnHover)}
          onMouseLeave={e => (e.currentTarget.style.color = colors.closeBtn)}
        >
          <IconClose color="currentColor" />
        </button>
      </div>

      {/* ── TR/EN + Theme toggles ── */}
      <div
        className="flex-shrink-0 flex items-center gap-2 px-4 py-2.5"
        style={{ borderBottom: `1px solid ${colors.border}` }}
      >
        {/* Language */}
        <button
          onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')}
          className="flex items-center gap-1.5 flex-1 justify-center px-2.5 py-1.5 rounded-lg
            text-xs font-semibold tracking-tight transition-all duration-200 hover:opacity-90 active:scale-95"
          style={{
            backgroundColor: 'rgba(0,217,128,0.1)',
            color: '#00d980',
            border: '1px solid rgba(0,217,128,0.18)',
          }}
        >
          <Globe size={11} strokeWidth={2} />
          <span>{lang === 'tr' ? 'TR' : 'EN'}</span>
        </button>

        {/* Theme */}
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200"
          style={{
            backgroundColor: colors.utilBtn,
            color: colors.textMuted,
          }}
          title={isDark ? 'Açık Mod' : 'Koyu Mod'}
          onMouseEnter={e => (e.currentTarget.style.color = colors.textPrimary)}
          onMouseLeave={e => (e.currentTarget.style.color = colors.textMuted)}
        >
          {isDark
            ? <Sun size={14} strokeWidth={1.8} />
            : <Moon size={14} strokeWidth={1.8} />}
        </button>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3">

        {/* Section label */}
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.12em] px-3 mb-2 mt-0.5"
          style={{ color: colors.textFaint }}
        >
          {lang === 'tr' ? 'Menü' : 'Navigation'}
        </p>

        {/* Nav links */}
        <div className="space-y-0.5 mb-5">
          {navItems.map(item => {
            const isActive = currentPage === item.key;
            const label = lang === 'tr' ? item.labelTr : item.labelEn;
            return (
              <button
                key={item.key}
                onClick={() => setCurrentPage(item.key)}
                className="w-full flex items-center gap-3 px-3 py-[9px] rounded-xl
                  text-[13.5px] font-medium tracking-tight text-left
                  transition-all duration-150 active:scale-[0.98]"
                style={{
                  backgroundColor: isActive ? colors.activeBg : 'transparent',
                  color: isActive ? '#00d980' : colors.textSecondary,
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = colors.hoverBg;
                    e.currentTarget.style.color = colors.textPrimary;
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = colors.textSecondary;
                  }
                }}
              >
                <item.icon
                  size={16}
                  strokeWidth={isActive ? 2 : 1.6}
                  color={isActive ? '#00d980' : colors.iconInactive}
                />
                <span className="flex-1">{label}</span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Scan History ── */}
        {scanHistory.length > 0 && (
          <div>
            <button
              className="w-full flex items-center justify-between px-3 py-1.5 mb-1
                rounded-lg text-[10px] font-semibold uppercase tracking-[0.1em]
                transition-colors duration-150"
              style={{ color: colors.textFaint }}
              onClick={() => setHistoryOpen(h => !h)}
              onMouseEnter={e => (e.currentTarget.style.color = colors.textMuted)}
              onMouseLeave={e => (e.currentTarget.style.color = colors.textFaint)}
            >
              <div className="flex items-center gap-1.5">
                <History size={10} strokeWidth={2} />
                <span>{lang === 'tr' ? 'Tarama Geçmişi' : 'Scan History'}</span>
              </div>
              {historyOpen
                ? <ChevronUp size={10} strokeWidth={2} />
                : <ChevronDown size={10} strokeWidth={2} />}
            </button>

            {historyOpen && (
              <div className="space-y-0.5">
                {/* Table header */}
                <div
                  className="flex items-center gap-2 px-3 py-1 text-[9.5px] font-semibold uppercase tracking-wide"
                  style={{ color: colors.textFaint }}
                >
                  <span className="flex-1">{lang === 'tr' ? 'Marka' : 'Brand'}</span>
                  <span className="w-8 text-right">{lang === 'tr' ? 'Puan' : 'Scr'}</span>
                  <span className="w-5 text-center">{lang === 'tr' ? 'Not' : 'Grd'}</span>
                </div>
                {/* Rows */}
                {scanHistory.map((scan, idx) => (
                  (() => {
                    const grade = scoreToGrade(scan.overallScore);
                    return (
                  <button
                    key={scan.id ?? idx}
                    className="w-full flex items-center gap-2 px-3 py-[7px] rounded-xl text-left
                      transition-all duration-100"
                    style={{ color: colors.textMuted }}
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = colors.hoverBg;
                      e.currentTarget.style.color = colors.textPrimary;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = colors.textMuted;
                    }}
                    onClick={() => {
                      sessionStorage.setItem('ozscan_autosearch', scan.brand);
                      setCurrentPage('scanner');
                    }}
                  >
                    <div
                      className="w-5 h-5 rounded-md flex items-center justify-center
                        text-[10px] font-bold flex-shrink-0 text-[#00d980]"
                      style={{ backgroundColor: 'rgba(0,217,128,0.1)' }}
                    >
                      {scan.brand.charAt(0).toUpperCase()}
                    </div>
                    <span className="flex-1 text-[12px] font-medium truncate">{scan.brand}</span>
                    <span
                      className="w-8 text-[11px] font-bold text-right"
                      style={{ color: scan.overallScore >= 70 ? '#00d980' : scan.overallScore >= 50 ? '#eab308' : '#ef4444' }}
                    >
                      {scan.overallScore}
                    </span>
                    <span
                      className="w-5 text-center text-[11px] font-black"
                      style={{ color: gradeColor(grade) }}
                    >
                      {grade}
                    </span>
                  </button>
                    );
                  })()
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* ── Bottom: Credits + Settings + User ── */}
      <div
        className="flex-shrink-0 px-2.5 py-3 space-y-1"
        style={{ borderTop: `1px solid ${colors.border}` }}
      >
        {/* Credits chip */}
        {user && (
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl mb-0.5"
            style={{ backgroundColor: 'rgba(0,217,128,0.07)' }}
          >
            <Zap size={13} strokeWidth={2} color="#00d980" className="flex-shrink-0" />
            <span className="text-[12px] font-semibold flex-1" style={{ color: '#00d980' }}>
              {user.credits} {lang === 'tr' ? 'Kredi' : 'Credits'}
            </span>
            <span
              className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full"
              style={{ backgroundColor: 'rgba(0,217,128,0.15)', color: '#00d980' }}
            >
              {user.plan}
            </span>
          </div>
        )}

        {/* Settings */}
        <button
          onClick={() => setCurrentPage('settings')}
          className="w-full flex items-center gap-3 px-3 py-[9px] rounded-xl
            text-[13px] font-medium transition-all duration-150"
          style={{ color: colors.textMuted }}
          onMouseEnter={e => {
            e.currentTarget.style.backgroundColor = colors.hoverBg;
            e.currentTarget.style.color = colors.textPrimary;
          }}
          onMouseLeave={e => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = colors.textMuted;
          }}
        >
          <Settings size={15} strokeWidth={1.6} />
          <span className="tracking-tight">{lang === 'tr' ? 'Ayarlar' : 'Settings'}</span>
        </button>

        {/* User + Logout */}
        {user && (
          <div
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl"
            style={{ backgroundColor: colors.userRow }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 text-black"
              style={{ backgroundColor: '#00d980' }}
            >
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div
                className="text-[12.5px] font-semibold truncate leading-tight"
                style={{ color: colors.textPrimary }}
              >
                {user.name.split(' ')[0]}
              </div>
              <div
                className="text-[10px] truncate leading-tight"
                style={{ color: colors.textFaint }}
              >
                {user.email}
              </div>
            </div>
            <button
              onClick={logout}
              title={lang === 'tr' ? 'Çıkış' : 'Logout'}
              className="p-1 rounded-lg transition-colors"
              style={{ color: colors.textFaint }}
              onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')}
              onMouseLeave={e => (e.currentTarget.style.color = colors.textFaint)}
            >
              <LogOut size={13} strokeWidth={1.8} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
