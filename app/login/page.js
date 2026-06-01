'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { connectSocket } from '@/lib/socket';
import { LogIn, HelpCircle } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setUser } = useStore();
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setUser(data.user);
        connectSocket();
        router.push('/dashboard');
      } else {
        setError(data.error || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Connection failed. Please check if your server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-12 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-none p-8 flex flex-col gap-6 relative overflow-hidden">
        {/* Sky blue glowing accent background blobs */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-sky-400/10 dark:bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-400/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Brand header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-sky-500 flex items-center justify-center font-bold text-white text-lg shadow-lg shadow-sky-200 dark:shadow-none">
            DS
          </div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">Welcome to DEVSAMP CYBER OS</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">The digital operations control center for your Multi-Service Cafe.</p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950/30 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-semibold text-center animate-shake">
            {error}
          </div>
        )}

        {/* Login form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Username</label>
            <input
              type="text"
              required
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm transition-all duration-150"
              placeholder="e.g. admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Password</label>
            <input
              type="password"
              required
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 text-sm transition-all duration-150"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 rounded-xl bg-sky-500 text-white font-bold hover:bg-sky-600 active:scale-95 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 shadow-md shadow-sky-100 dark:shadow-none"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Launch OS</span>
              </>
            )}
          </button>
        </form>

        {/* Seeding helper info */}
        <div className="p-3.5 border border-sky-100 dark:border-slate-800 bg-sky-50/30 dark:bg-slate-900/50 rounded-2xl flex gap-3 items-start text-xs text-sky-700 dark:text-sky-400">
          <HelpCircle className="w-4 h-4 shrink-0 text-sky-500 mt-0.5" />
          <div className="flex flex-col gap-1">
            <span className="font-bold">First Time Booting?</span>
            <span className="leading-relaxed text-[11px] text-slate-500 dark:text-slate-400">
              Submit any login request to automatically seed the database. Log in with username <strong className="text-sky-600 dark:text-sky-400">admin</strong> and password <strong className="text-sky-600 dark:text-sky-400">admin123</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
