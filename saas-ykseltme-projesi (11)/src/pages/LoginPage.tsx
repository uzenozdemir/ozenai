import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const { t, lang, theme, login, setCurrentPage } = useApp();
  const isLight = theme === 'light';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const msg = sessionStorage.getItem('ozscan_login_notice');
    if (msg) {
      setNotice(msg);
      sessionStorage.removeItem('ozscan_login_notice');
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!email || !password) {
      setError(t('auth_error_fields'));
      setLoading(false);
      return;
    }

    const res = login(email, password);
    if (!res.success) {
      setError(res.error || t('error'));
      setLoading(false);
      return;
    }

    const next = sessionStorage.getItem('ozscan_post_login_page');
    if (next) sessionStorage.removeItem('ozscan_post_login_page');
    setCurrentPage(next || 'dashboard');
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-14" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden border"
        style={{
          backgroundColor: isLight ? '#ffffff' : '#0f0f0f',
          borderColor: isLight ? '#e5e7eb' : '#1e1e1e',
          boxShadow: isLight ? '0 20px 60px rgba(0,0,0,0.12)' : '0 20px 60px rgba(0,0,0,0.6)',
        }}
      >
        <div className="h-1 bg-gradient-to-r from-green-500 to-emerald-400" />
        <div className="p-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('auth_login_title')}
          </h1>
          <p className="text-sm mt-1 text-slate-700 dark:text-zinc-400">{t('auth_login_desc')}</p>

          {notice && (
            <div className="mt-5 rounded-xl px-4 py-3 text-sm border" style={{ backgroundColor: 'rgba(234,179,8,0.08)', borderColor: 'rgba(234,179,8,0.25)', color: '#a16207' }}>
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl px-4 py-3 text-sm border" style={{ backgroundColor: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.25)', color: '#ef4444' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300 mb-1.5">{t('auth_email')}</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full rounded-xl pl-10 pr-4 py-3 text-sm outline-none border border-zinc-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-zinc-600 focus:border-green-500"
                  placeholder="ozdemir@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-zinc-300 mb-1.5">{t('auth_password')}</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full rounded-xl pl-10 pr-10 py-3 text-sm outline-none border border-zinc-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-zinc-600 focus:border-green-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-500 hover:bg-green-400 disabled:opacity-60 disabled:cursor-not-allowed text-black font-semibold rounded-xl py-3 text-sm transition-all"
            >
              {loading ? t('loading') : t('auth_login_btn')}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setCurrentPage('register')}
              className="text-sm text-slate-700 dark:text-zinc-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
            >
              {t('auth_switch_signup')}
            </button>
          </div>

          <div className="mt-6 text-center text-xs text-slate-500 dark:text-zinc-500">
            {lang === 'tr'
              ? 'Bu oturum sistemi tarayıcı içi demo amaçlıdır.'
              : 'This sign-in is a browser-local demo.'}
          </div>
        </div>
      </div>
    </div>
  );
}

