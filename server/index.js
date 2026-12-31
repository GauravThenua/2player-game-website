import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { CATEGORIES, GAMES } from './catalog.js';
import { RoomManager } from './rooms.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 10000,
  pingTimeout: 20000,
});

const rooms = new RoomManager(io);

app.use(express.json());
app.use(express.static(PUBLIC_DIR));

// Public API endpoints
app.get('/api/games', (_req, res) => {
  res.json({ categories: CATEGORIES, games: GAMES });
});

app.get('/api/room/:code', (req, res) => {
  const info = rooms.getRoomInfo(req.params.code);
  if (!info) return res.status(404).json({ error: 'Room not found' });
  res.json(info);
});

app.get('/api/stats', (_req, res) => {
  res.json(rooms.getLobbyStats());
});

// Clean SPA routing for invite links like /room/ABC123
app.get('/room/:code', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Socket.IO realtime events
io.on('connection', (socket) => {
  socket.emit('lobby:stats', rooms.getLobbyStats());

  socket.on('room:create', (payload = {}, ack) => {
    const { gameId, playerId, playerName } = payload;
    if (!playerId) return ack?.({ error: 'Missing player ID.' });
    const { room, slot } = rooms.createRoom({ gameId, playerId, playerName, socket });
    const meta = rooms.serializeRoomMeta(room);
    const state = rooms.serializeStateForSlot(room, slot);
    socket.emit('room:state', { meta, state, slot });
    ack?.({ ok: true, code: room.code, slot, meta, state });
  });

  socket.on('room:join', (payload = {}, ack) => {
    const { code, playerId, playerName } = payload;
    if (!playerId) return ack?.({ error: 'Missing player ID.' });
    const result = rooms.joinRoom({ code, playerId, playerName, socket });
    if (result.error) return ack?.({ error: result.error, code: result.code, gameId: result.gameId });
    const meta = rooms.serializeRoomMeta(result.room);
    const state = rooms.serializeStateForSlot(result.room, result.slot);
    ack?.({ ok: true, code: result.room.code, slot: result.slot, meta, state, reconnected: result.reconnected });
  });

  socket.on('room:leave', () => {
    rooms.explicitLeave(socket);
  });

  socket.on('player:name', (name) => {
    rooms.updatePlayerName(socket, name);
  });

  socket.on('game:action', (payload) => {
    rooms.handleAction(socket, payload);
  });

  socket.on('game:input', (payload) => {
    rooms.handleInput(socket, payload);
  });

  socket.on('game:rematch', () => {
    rooms.requestRematch(socket);
  });

  socket.on('game:switch', (gameId) => {
    rooms.switchGame(socket, gameId);
  });

  socket.on('chat:send', (text) => {
    rooms.sendChat(socket, text);
  });

  socket.on('room:react', (emoji) => {
    rooms.sendReaction(socket, emoji);
  });

  socket.on('disconnect', () => {
    rooms.leaveCurrentRoom(socket);
  });
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`\n  DuoPlay server running at http://localhost:${PORT}\n`);
});
