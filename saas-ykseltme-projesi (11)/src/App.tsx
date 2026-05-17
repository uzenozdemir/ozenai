import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AnalysisCenterPage } from './pages/AnalysisCenterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ScannerPage } from './pages/ScannerPage';
import { BattlePage } from './pages/BattlePage';
import { WatchlistPage } from './pages/WatchlistPage';
import { PricingPage } from './pages/PricingPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

// ── Raw SVG icons — no lucide dependency, immune to icon-library errors ───────

// Hamburger (3 lines) — shown when sidebar is CLOSED
function IconHamburger({ color = 'currentColor' }: { color?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6"  x2="21" y2="6"  />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  AuthenticatedLayout
//
//  STATE: const [isSidebarOpen, setIsSidebarOpen] = useState(true)
//
//  MAIN CONTENT DYNAMIC CLASSES (Requirement 1):
//    Open  → ml-64  w-[calc(100%-16rem)]  (content pushed right, sidebar visible)
//    Closed → ml-0  w-full               (content fills whole screen)
//    All transitions: transition-all duration-500 + cubic-bezier(0.4,0,0.2,1)
//
//  DUAL BUTTON STRATEGY (Requirement 2):
//    • X (close) button → lives INSIDE <Sidebar>, slides off-screen with it
//    • Hamburger (open) button → in main content, visible ONLY when closed
//      Uses opacity+pointer-events transition so it fades in smoothly
// ─────────────────────────────────────────────────────────────────────────────
function AuthenticatedLayout({ renderPage }: { renderPage: () => React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { theme } = useApp();
  const isDark = theme !== 'light';

  return (
    // Outer wrapper — fixed size, no scroll on body
    <div
      className="flex h-screen overflow-hidden"
      style={{ backgroundColor: isDark ? '#0B0F19' : '#F9FAFB' }}
    >
      {/* ── Sidebar — receives toggle function so inner X can close it ── */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(prev => !prev)}
      />

      {/* ── Mobile overlay — closes sidebar when tapped ── */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ─────────────────────────────────────────────────────────────────────
          MAIN CONTENT AREA
          Dynamic Tailwind classes control margin + width so content
          never overlaps or gets squished by the sidebar.

          Open  → ml-64 w-[calc(100%-16rem)] — content slides right 256px
          Closed → ml-0 w-full              — content occupies full width

          Transition: 500ms cubic-bezier(0.4, 0, 0.2, 1) — "oil-smooth"
          (Requirement 1 + 3)
      ───────────────────────────────────────────────────────────────────── */}
      <div
        className={`
          h-screen overflow-y-auto relative
          transition-all duration-500
          ${isSidebarOpen
            ? 'lg:ml-64 lg:w-[calc(100%-16rem)] ml-0 w-full'
            : 'ml-0 w-full'
          }
        `}
        style={{
          backgroundColor: isDark ? '#0B0F19' : '#F9FAFB',
          transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* ── FLOATING HAMBURGER BUTTON (Requirement 2) ──
            Visible ONLY when sidebar is closed.
            Uses opacity + pointer-events so it fades in/out smoothly
            instead of hard-appearing. z-[60] so it's always tappable.
            Raw SVG — no icon library issues.
        */}
        <button
          onClick={() => setIsSidebarOpen(true)}
          aria-label="Menüyü aç"
          title="Menüyü aç"
          className="fixed top-[18px] left-4 z-[60] p-2 rounded-xl transition-all duration-300"
          style={{
            backgroundColor: isDark ? '#1f2937' : '#E5E7EB',
            border: isDark
              ? '1px solid rgba(255,255,255,0.08)'
              : '1px solid rgba(0,0,0,0.1)',
            boxShadow: isDark
              ? '0 2px 12px rgba(0,0,0,0.5)'
              : '0 2px 8px rgba(0,0,0,0.12)',
            // Fade in when closed, invisible when open
            opacity: isSidebarOpen ? 0 : 1,
            pointerEvents: isSidebarOpen ? 'none' : 'auto',
            transform: isSidebarOpen ? 'scale(0.85)' : 'scale(1)',
          }}
        >
          <IconHamburger color={isDark ? '#ffffff' : '#111827'} />
        </button>

        {/* Page content — full height scroll */}
        <div className="min-h-full">
          {renderPage()}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  App Content — page routing
// ─────────────────────────────────────────────────────────────────────────────
function AppContent() {
  const { currentPage, isAuthenticated } = useApp();

  const renderPage = () => {
    switch (currentPage) {
      case 'home':       return isAuthenticated ? <AnalysisCenterPage /> : <HomePage />;
      case 'dashboard':  return <DashboardPage />;
      case 'scanner':    return <ScannerPage />;
      case 'battle':     return <BattlePage />;
      case 'watchlist':  return <WatchlistPage />;
      case 'pricing':    return <PricingPage />;
      case 'settings':   return isAuthenticated ? <SettingsPage /> : <LoginPage />;
      case 'login':      return <LoginPage />;
      case 'register':   return <RegisterPage />;
      default:           return isAuthenticated ? <AnalysisCenterPage /> : <HomePage />;
    }
  };

  if (isAuthenticated) {
    return <AuthenticatedLayout renderPage={renderPage} />;
  }

  // Guest layout
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-base)' }}>
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      {!['dashboard', 'settings'].includes(currentPage) && <Footer />}
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
