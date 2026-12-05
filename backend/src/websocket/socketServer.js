const { Server } = require('socket.io');

/** Socket.IO per funzionalità realtime (es. live); senza chat interna DM. */
function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: [
        process.env.FRONTEND_URL || 'http://localhost:3000',
        process.env.FRONTEND_URL?.replace('http://', 'https://'),
        'http://localhost:3000',
        'https://localhost:3000',
        /^http:\/\/192\.168\.\d+\.\d+:3000$/,
        /^http:\/\/10\.\d+\.\d+\.\d+:3000$/,
        'https://findmiss.it',
        'https://www.findmiss.it',
        'https://findmiss.vercel.app',
      ].filter(Boolean),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connesso: ${socket.id}`);
    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnesso: ${socket.id}`);
    });
  });

  return io;
}

module.exports = { initializeSocket };