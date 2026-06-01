import { create } from 'zustand';

export const useStore = create((set, get) => ({
  user: null,
  setUser: (user) => set({ user }),
  
  theme: 'light',
  toggleTheme: () => {
    // Force light theme
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      root.classList.remove('dark');
      root.classList.add('light');
    }
    set({ theme: 'light' });
  },
  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      const root = window.document.documentElement;
      root.classList.remove('dark');
      root.classList.add('light');
    }
    set({ theme: 'light' });
  },

  pcs: [
    { pcNumber: 'PC-1', status: 'idle', activeWork: '', operatorName: '' },
    { pcNumber: 'PC-2', status: 'idle', activeWork: '', operatorName: '' },
    { pcNumber: 'PC-3', status: 'idle', activeWork: '', operatorName: '' },
    { pcNumber: 'PC-4', status: 'idle', activeWork: '', operatorName: '' },
    { pcNumber: 'PC-5', status: 'idle', activeWork: '', operatorName: '' },
  ],
  setPCs: (pcs) => set({ pcs }),
  updatePC: (pcNumber, status, activeWork, operatorName) => {
    set((state) => ({
      pcs: state.pcs.map((pc) =>
        pc.pcNumber === pcNumber
          ? { ...pc, status, activeWork, operatorName, lastActive: new Date() }
          : pc
      ),
    }));
  },

  notifications: [],
  addNotification: (notification) =>
    set((state) => ({
      notifications: [
        { id: Math.random().toString(36).substring(7), createdAt: new Date(), read: false, ...notification },
        ...state.notifications,
      ].slice(0, 50), // keep last 50
    })),
  markAllNotificationsAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
  clearNotifications: () => set({ notifications: [] }),

  socket: null,
  setSocket: (socket) => set({ socket }),
}));
