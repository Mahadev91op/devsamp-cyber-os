'use client';

import { useStore } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { Sun, Moon, Bell, Search, LogOut } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function Topbar() {
  const { theme, toggleTheme, notifications, markAllNotificationsAsRead, setUser } = useStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const router = useRouter();

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        setUser(null);
        router.push('/login');
      }
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  // Close notifications dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Trigger search palette event manually
  const triggerSearch = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
    });
    window.dispatchEvent(event);
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md flex items-center justify-between px-6 z-10 sticky top-0">
      {/* Left: Command palette launcher */}
      <button
        onClick={triggerSearch}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs w-48 text-left hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100/50 dark:hover:bg-slate-800/80 cursor-pointer transition-all duration-150"
      >
        <Search className="w-3.5 h-3.5" />
        <span>Search anything...</span>
        <span className="ml-auto font-mono text-[9px] border border-slate-200 dark:border-slate-700 px-1 py-0.5 rounded bg-white dark:bg-slate-900">
          Ctrl K
        </span>
      </button>

      {/* Right: Actions (Theme, notifications, logout) */}
      <div className="flex items-center gap-3">
        {/* Notifications feed dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setNotifOpen(!notifOpen);
              if (!notifOpen) markAllNotificationsAsRead();
            }}
            className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 relative cursor-pointer transition-colors duration-150"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-sky-500 text-white font-bold text-[9px] flex items-center justify-center rounded-full animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl shadow-slate-900/10 overflow-hidden flex flex-col max-h-[350px]">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
                <span className="font-semibold text-xs text-slate-700 dark:text-slate-200">System Notifications</span>
                <span className="text-[10px] text-slate-400">Realtime logs</span>
              </div>
              <div className="overflow-y-auto p-2 flex flex-col gap-1">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No active notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-lg border border-slate-50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors duration-150 flex flex-col gap-0.5 text-left"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          n.type === 'revenue' ? 'bg-emerald-500' :
                          n.type === 'task' ? 'bg-amber-500' :
                          n.type === 'customer' ? 'bg-blue-500' : 'bg-sky-400'
                        }`} />
                        <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">{n.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="p-2 border border-rose-100 dark:border-rose-950/40 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 cursor-pointer transition-colors duration-150"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
