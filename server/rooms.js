import { GAME_MAP, isValidGame } from './catalog.js';
import { createGameEngine, handleGameAction, handleGameInput, tickGame } from './games/index.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DISCONNECT_GRACE_MS = 45_000;
const EMPTY_ROOM_TTL_MS = 30 * 60_000;

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // code -> room
    this.socketToRoom = new Map(); // socket.id -> { code, playerId, slot }

    // Real-time game tick loop (~30 Hz)
    this.tickInterval = setInterval(() => this.tickAllRooms(), 1000 / 30);

    // Cleanup stale rooms every 60s
    this.cleanupInterval = setInterval(() => this.cleanupRooms(), 60_000);
  }

  generateCode() {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  sanitizeName(name, fallback) {
    const cleaned = String(name || '').replace(/[<>]/g, '').trim().slice(0, 18);
    return cleaned || fallback;
  }

  createRoom({ gameId, playerId, playerName, socket }) {
    const validGame = isValidGame(gameId) ? gameId : 'tictactoe';
    const code = this.generateCode();

    const room = {
      code,
      gameId: validGame,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      players: [
        {
          slot: 0,
          id: playerId,
          name: this.sanitizeName(playerName, 'Player 1'),
          socketId: socket.id,
          connected: true,
          disconnectedAt: null,
          wins: 0,
        },
        null,
      ],
      messages: [],
      gameState: null,
      rematchVotes: new Set(),
      pendingSwitch: null,
      lastTick: Date.now(),
      lastBroadcast: 0,
      winnerRecorded: false,
      drawCount: 0,
    };

    room.gameState = createGameEngine(validGame, room);
    this.rooms.set(code, room);
    this.leaveCurrentRoom(socket);
    socket.join(code);
    this.socketToRoom.set(socket.id, { code, playerId, slot: 0 });
    this.broadcastLobbyStats();
    return { room, slot: 0 };
  }

  joinRoom({ code, playerId, playerName, socket }) {
    const normalized = String(code || '').trim().toUpperCase();
    const room = this.rooms.get(normalized);
    if (!room) {
      return { error: 'Room not found. The invite link may have expired.' };
    }

    room.lastActivity = Date.now();

    // Check reconnection by playerId
    const existingIdx = room.players.findIndex((p) => p && p.id === playerId);
    if (existingIdx !== -1) {
      const p = room.players[existingIdx];
      p.socketId = socket.id;
      p.connected = true;
      p.disconnectedAt = null;
      if (playerName) p.name = this.sanitizeName(playerName, p.name);
      this.leaveCurrentRoom(socket);
      socket.join(normalized);
      this.socketToRoom.set(socket.id, { code: normalized, playerId, slot: existingIdx });
      this.pushSystemMessage(room, `${p.name} reconnected.`);
      this.emitRoomState(room);
      this.broadcastLobbyStats();
      return { room, slot: existingIdx, reconnected: true };
    }

    // Check if an empty seat exists (or expired disconnected seat)
    let openSlot = room.players.findIndex((p) => p === null);
    if (openSlot === -1) {
      openSlot = room.players.findIndex(
        (p) => p && !p.connected && p.disconnectedAt && Date.now() - p.disconnectedAt > DISCONNECT_GRACE_MS
      );
    }

    if (openSlot === -1) {
      return { error: 'This room is already full (2/2 players).', code: normalized, gameId: room.gameId };
    }

    const name = this.sanitizeName(playerName, `Player ${openSlot + 1}`);
    room.players[openSlot] = {
      slot: openSlot,
      id: playerId,
      name,
      socketId: socket.id,
      connected: true,
      disconnectedAt: null,
      wins: room.players[openSlot]?.wins || 0,
    };

    this.leaveCurrentRoom(socket);
    socket.join(normalized);
    this.socketToRoom.set(socket.id, { code: normalized, playerId, slot: openSlot });
    this.pushSystemMessage(room, `${name} joined the game!`);

    // Start / reset game freshly once both players are seated
    if (this.isRoomFull(room)) {
      room.gameState = createGameEngine(room.gameId, room);
      room.rematchVotes.clear();
      room.winnerRecorded = false;
      room.lastTick = Date.now();
    }

    this.emitRoomState(room);
    this.broadcastLobbyStats();
    return { room, slot: openSlot };
  }

  leaveCurrentRoom(socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    socket.leave(info.code);
    this.socketToRoom.delete(socket.id);

    const room = this.rooms.get(info.code);
    if (!room) return;
    const player = room.players[info.slot];
    if (player && player.socketId === socket.id) {
      player.connected = false;
      player.disconnectedAt = Date.now();
      room.lastActivity = Date.now();
      this.pushSystemMessage(room, `${player.name} disconnected. Holding seat for 45s...`);
      this.emitRoomState(room);
    }
    this.broadcastLobbyStats();
  }

  explicitLeave(socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    socket.leave(info.code);
    this.socketToRoom.delete(socket.id);

    const room = this.rooms.get(info.code);
    if (!room) return;
    const player = room.players[info.slot];
    if (player && player.id === info.playerId) {
      const name = player.name;
      room.players[info.slot] = null;
      room.rematchVotes.clear();
      room.pendingSwitch = null;
      room.lastActivity = Date.now();
      this.pushSystemMessage(room, `${name} left the room.`);
      if (!room.players[0] && !room.players[1]) {
        this.rooms.delete(info.code);
      } else {
        this.emitRoomState(room);
      }
    }
    this.broadcastLobbyStats();
  }

  updatePlayerName(socket, newName) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    const player = room.players[info.slot];
    if (!player) return;
    const clean = this.sanitizeName(newName, player.name);
    if (clean === player.name) return;
    const old = player.name;
    player.name = clean;
    this.pushSystemMessage(room, `${old} is now known as ${clean}.`);
    this.emitRoomState(room);
  }

  isRoomFull(room) {
    return Boolean(room.players[0] && room.players[1]);
  }

  handleAction(socket, payload) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    room.lastActivity = Date.now();

    if (!this.isRoomFull(room)) return;

    const changed = handleGameAction(room, info.slot, payload);
    if (changed) {
      this.recordOutcomeIfFinished(room);
      this.emitGameState(room);
    }
  }

  handleInput(socket, payload) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    room.lastActivity = Date.now();
    if (!this.isRoomFull(room)) return;

    handleGameInput(room, info.slot, payload);
  }

  requestRematch(socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    room.lastActivity = Date.now();

    if (!this.isRoomFull(room)) return;

    room.rematchVotes.add(info.slot);
    if (room.rematchVotes.size >= 2) {
      room.rematchVotes.clear();
      room.winnerRecorded = false;
      room.gameState = createGameEngine(room.gameId, room, { prevState: room.gameState });
      room.lastTick = Date.now();
      this.pushSystemMessage(room, `Rematch started! Good luck!`);
      this.emitRoomState(room);
    } else {
      const p = room.players[info.slot];
      this.pushSystemMessage(room, `${p?.name || 'Player'} wants a rematch!`);
      this.emitRoomState(room);
    }
  }

  switchGame(socket, newGameId) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room || !isValidGame(newGameId)) return;
    room.lastActivity = Date.now();

    room.gameId = newGameId;
    room.rematchVotes.clear();
    room.winnerRecorded = false;
    room.gameState = createGameEngine(newGameId, room);
    room.lastTick = Date.now();

    const p = room.players[info.slot];
    const g = GAME_MAP[newGameId];
    this.pushSystemMessage(room, `${p?.name || 'Player'} switched the game to ${g.name}!`);
    this.emitRoomState(room);
  }

  sendChat(socket, text) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    const player = room.players[info.slot];
    if (!player) return;
    const clean = String(text || '').trim().slice(0, 180);
    if (!clean) return;
    room.lastActivity = Date.now();

    const msg = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      type: 'chat',
      slot: info.slot,
      sender: player.name,
      text: clean,
      ts: Date.now(),
    };
    room.messages.push(msg);
    if (room.messages.length > 60) room.messages.shift();
    this.io.to(room.code).emit('chat:message', msg);
  }

  sendReaction(socket, emoji) {
    const allowed = new Set(['🔥', '😂', '👏', 'GG', '😮', '💀', '🏆', '❤️', '⚡', '😎']);
    const info = this.socketToRoom.get(socket.id);
    if (!info || !allowed.has(emoji)) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    const player = room.players[info.slot];
    if (!player) return;
    this.io.to(room.code).emit('room:reaction', {
      slot: info.slot,
      sender: player.name,
      emoji,
      ts: Date.now(),
    });
  }

  pushSystemMessage(room, text) {
    const msg = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      type: 'system',
      text,
      ts: Date.now(),
    };
    room.messages.push(msg);
    if (room.messages.length > 60) room.messages.shift();
    this.io.to(room.code).emit('chat:message', msg);
  }

  recordOutcomeIfFinished(room) {
    const gs = room.gameState;
    if (!gs || gs.status !== 'finished' || room.winnerRecorded) return;
    room.winnerRecorded = true;
    if (gs.winner === 0 || gs.winner === 1) {
      if (room.players[gs.winner]) {
        room.players[gs.winner].wins += 1;
      }
    } else if (gs.winner === 'draw') {
      room.drawCount += 1;
    }
    this.emitRoomMeta(room);
  }

  serializeRoomMeta(room) {
    return {
      code: room.code,
      gameId: room.gameId,
      players: room.players.map((p) =>
        p
          ? {
              slot: p.slot,
              name: p.name,
              connected: p.connected,
              wins: p.wins,
            }
          : null
      ),
      drawCount: room.drawCount,
      rematchVotes: Array.from(room.rematchVotes),
      isFull: this.isRoomFull(room),
      messages: room.messages.slice(-30),
    };
  }

  serializeStateForSlot(room, slot) {
    const gs = room.gameState;
    if (!gs) return null;
    if (typeof gs.forSlot === 'function') {
      return gs.forSlot(slot);
    }
    // Strip private helper functions if any
    const { _internal, ...pub } = gs;
    return pub;
  }

  emitRoomMeta(room) {
    this.io.to(room.code).emit('room:meta', this.serializeRoomMeta(room));
  }

  emitRoomState(room) {
    const meta = this.serializeRoomMeta(room);
    for (const p of room.players) {
      if (p && p.connected && p.socketId) {
        const state = this.serializeStateForSlot(room, p.slot);
        this.io.to(p.socketId).emit('room:state', { meta, state, slot: p.slot });
      }
    }
  }

  emitGameState(room) {
    for (const p of room.players) {
      if (p && p.connected && p.socketId) {
        const state = this.serializeStateForSlot(room, p.slot);
        this.io.to(p.socketId).emit('game:state', state);
      }
    }
  }

  getRoomInfo(code) {
    const normalized = String(code || '').trim().toUpperCase();
    const room = this.rooms.get(normalized);
    if (!room) return null;
    return {
      code: room.code,
      gameId: room.gameId,
      playerCount: room.players.filter(Boolean).length,
      isFull: this.isRoomFull(room),
      players: room.players.filter(Boolean).map((p) => ({ name: p.name, slot: p.slot })),
    };
  }

  getLobbyStats() {
    let onlinePlayers = 0;
    for (const room of this.rooms.values()) {
      for (const p of room.players) {
        if (p && p.connected) onlinePlayers += 1;
      }
    }
    return {
      onlinePlayers: Math.max(onlinePlayers, this.io.engine?.clientsCount || 0),
      activeRooms: this.rooms.size,
    };
  }

  broadcastLobbyStats() {
    this.io.emit('lobby:stats', this.getLobbyStats());
  }

  tickAllRooms() {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (!this.isRoomFull(room)) continue;
      // Pause realtime loop if a player is disconnected
      if (!room.players[0]?.connected || !room.players[1]?.connected) {
        room.lastTick = now;
        continue;
      }
      const dt = Math.min(0.06, Math.max(0.001, (now - room.lastTick) / 1000));
      room.lastTick = now;

      const updated = tickGame(room, dt, now);
      if (updated) {
        this.recordOutcomeIfFinished(room);
        this.emitGameState(room);
      }
    }
  }

  cleanupRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      let changed = false;
      for (let i = 0; i < 2; i++) {
        const p = room.players[i];
        if (p && !p.connected && p.disconnectedAt && now - p.disconnectedAt > DISCONNECT_GRACE_MS) {
          this.pushSystemMessage(room, `${p.name}'s seat expired.`);
          room.players[i] = null;
          room.rematchVotes.clear();
          changed = true;
        }
      }
      if (!room.players[0] && !room.players[1]) {
        this.rooms.delete(code);
      } else if (now - room.lastActivity > EMPTY_ROOM_TTL_MS && (!room.players[0]?.connected && !room.players[1]?.connected)) {
        this.rooms.delete(code);
      } else if (changed) {
        this.emitRoomState(room);
      }
    }
    this.broadcastLobbyStats();
  }
}
