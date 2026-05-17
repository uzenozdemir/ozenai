import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const { t, user, updateUser, setCurrentPage } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileMsg, setProfileMsg] = useState('');

  const creditsFromStorage = useMemo(() => {
    if (!user?.id) return user?.credits ?? 0;
    try {
      const users = JSON.parse(localStorage.getItem('ozscan_users') || '[]') as Array<{ id: string; credits?: number }>;
      const found = users.find(u => u.id === user.id);
      return typeof found?.credits === 'number' ? found.credits : (user.credits ?? 0);
    } catch {
      return user?.credits ?? 0;
    }
  }, [user?.credits, user?.id]);

  const [credits, setCredits] = useState<number>(creditsFromStorage);

  useEffect(() => {
    setCredits(creditsFromStorage);
  }, [creditsFromStorage]);

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{t('settings_title')}</h1>
          <p className="mt-1 text-sm text-slate-700 dark:text-zinc-400">
            {t('settings_profile')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-5">{t('settings_profile')}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-700 dark:text-zinc-400 mb-1.5">{t('settings_name')}</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none border border-zinc-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-zinc-500 focus:border-green-500"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-700 dark:text-zinc-400 mb-1.5">{t('settings_email')}</label>
                <input
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  type="email"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none border border-zinc-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-zinc-500 focus:border-green-500"
                />
              </div>
              {profileMsg && (
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm">
                  <CheckCircle size={14} />
                  {profileMsg}
                </div>
              )}
              <button
                onClick={() => {
                  if (!name || !email) { setProfileMsg(t('auth_error_fields')); return; }
                  updateUser({ name, email });
                  setProfileMsg(t('settings_saved'));
                  setTimeout(() => setProfileMsg(''), 3000);
                }}
                className="bg-green-500 hover:bg-green-400 text-black font-semibold px-6 py-3 rounded-xl text-sm transition-colors"
              >
                {t('settings_save')}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{t('settings_credits')}</div>
              <div className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">{t('nav_credits')}</div>
            </div>
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-yellow-500" />
              <span className="text-2xl font-black text-slate-900 dark:text-white">{credits}</span>
              <button
                onClick={() => setCurrentPage('pricing')}
                className="ml-3 text-xs font-semibold px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:opacity-90"
              >
                {t('settings_buy_credits')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
