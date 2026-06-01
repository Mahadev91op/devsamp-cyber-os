'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import CommandPalette from './CommandPalette';
import { usePathname, useRouter } from 'next/navigation';

export default function ClientWrapper({ children }) {
  const { user, setUser, theme, setTheme, addNotification } = useStore();
  const [mounted, setMounted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const pathname = usePathname();
  const router = useRouter();

  // Play a soft, professional synth notification chime
  const playSystemChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // A5
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.warn('Audio chime blocked by browser permissions', e);
    }
  };

  // Session Hydration & Socket hookup
  useEffect(() => {
    setMounted(true);
    
    // Check user session
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
          connectSocket();
        } else {
          setUser(null);
          if (pathname.startsWith('/dashboard')) {
            router.push('/login');
          }
        }
      })
      .catch(() => {
        setUser(null);
      });

    // Theme initialization
    setTheme('light');

    return () => {
      disconnectSocket();
    };
  }, [setUser, setTheme, pathname, router]);

  // Handle Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Listen to incoming socket notifications
  useEffect(() => {
    const handleNotification = (e) => {
      const notification = e.detail;
      playSystemChime();
      
      // Add a visual toast
      const newToast = {
        id: Math.random().toString(36).substring(7),
        title: notification.title,
        message: notification.message,
        type: notification.type,
      };
      
      setToasts((prev) => [...prev, newToast]);
      
      // Auto dismiss toast in 5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 5000);
    };

    window.addEventListener('notification-received', handleNotification);
    return () => window.removeEventListener('notification-received', handleNotification);
  }, []);

  if (!mounted) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {children}

      {/* Command Palette */}
      {paletteOpen && (
        <CommandPalette onClose={() => setPaletteOpen(false)} />
      )}

      {/* Realtime Toasts UI overlay */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-3 w-80 max-w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="p-4 rounded-xl border bg-white/95 dark:bg-slate-900/95 shadow-lg shadow-sky-100 dark:shadow-none border-sky-100 dark:border-slate-800 backdrop-blur-md flex flex-col gap-1 transform transition-all duration-300 animate-slide-up"
          >
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${
                toast.type === 'revenue' ? 'bg-emerald-500' :
                toast.type === 'task' ? 'bg-amber-500' :
                toast.type === 'customer' ? 'bg-blue-500' : 'bg-sky-400'
              }`} />
              <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-200">{toast.title}</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{toast.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
