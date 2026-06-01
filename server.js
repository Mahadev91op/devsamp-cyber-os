const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
const port = process.env.PORT || 3000;
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  // Attach socket.io
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Make Socket.io accessible in Next.js req if needed
  global.io = io;

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Handlers for synchronizing state instantly across client instances
    socket.on('sync-action', (data) => {
      // Broadcast action to all other clients
      socket.broadcast.emit('sync-action-receive', data);
    });

    socket.on('pc-status-change', (data) => {
      io.emit('pc-status-changed', data);
    });

    socket.on('new-notification', (data) => {
      socket.broadcast.emit('notification-received', data);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  httpServer.once('error', (err) => {
    console.error(err);
    process.exit(1);
  });

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
