import { io } from 'socket.io-client';
import { useStore } from './store';

let socket = null;

export function connectSocket() {
  if (typeof window === 'undefined') return null;
  
  if (socket) return socket;

  // Connect to the origin (custom Next.js + Socket.io server)
  socket = io(window.location.origin, {
    autoConnect: true,
  });

  socket.on('connect', () => {
    console.log('Socket connected with ID:', socket.id);
    useStore.getState().setSocket(socket);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
    useStore.getState().setSocket(null);
  });

  socket.on('sync-action-receive', (data) => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('sync-action', { detail: data });
      window.dispatchEvent(event);
    }
  });

  socket.on('pc-status-changed', (data) => {
    const { pcNumber, status, activeWork, operatorName } = data;
    useStore.getState().updatePC(pcNumber, status, activeWork, operatorName);
  });

  socket.on('notification-received', (data) => {
    useStore.getState().addNotification(data);
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('notification-received', { detail: data });
      window.dispatchEvent(event);
    }
  });

  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    useStore.getState().setSocket(null);
  }
}
