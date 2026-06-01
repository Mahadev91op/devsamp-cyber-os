import { getSocket } from './socket';

export function triggerSync(actionType, data = {}) {
  const socket = getSocket();
  if (socket) {
    socket.emit('sync-action', { actionType, data, timestamp: Date.now() });
  }
}

export function updatePCStatus(pcNumber, status, activeWork, operatorName) {
  const socket = getSocket();
  if (socket) {
    socket.emit('pc-status-change', { pcNumber, status, activeWork, operatorName });
  }
}

export function triggerNotification(title, message, type = 'service') {
  const socket = getSocket();
  if (socket) {
    socket.emit('new-notification', { title, message, type, createdAt: new Date() });
  }
}
