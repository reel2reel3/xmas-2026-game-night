import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

function computeBuildId() {
  try {
    const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    const match = html.match(/\/assets\/index-[^"']+\.js/);
    if (match) return match[0];
  } catch {
    // Dev mode without dist/index.html
  }
  return `dev-${Date.now()}`;
}

const SERVER_BUILD_ID = computeBuildId();

const PORT = Number(process.env.PORT) || 3001;

const app = express();
app.use(express.json());

// Basic CORS headers for local dev API requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

// Health endpoint for Railway / monitoring
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size, uptime: Math.floor(process.uptime()), buildId: SERVER_BUILD_ID });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 20000,
  pingTimeout: 20000,
});

const DEFAULT_CONTESTANTS = [
  { id: 'team-1', name: 'Team North Pole', score: 0, packScore: 0, nightTotal: 0, color: '#C81D25', avatar: '🎅', streak: 0, active: true, teamName: 'Team Red', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
  { id: 'team-2', name: 'Team Evergreen', score: 0, packScore: 0, nightTotal: 0, color: '#1B7A4E', avatar: '🎄', streak: 0, active: true, teamName: 'Team Green', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
  { id: 'team-3', name: 'Team Starlight', score: 0, packScore: 0, nightTotal: 0, color: '#F5C542', avatar: '⭐', streak: 0, active: true, teamName: 'Team Gold', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
];

function normalizeRoomCode(code) {
  return String(code || 'XMAS').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'XMAS';
}

function createInitialState(roomCode) {
  return {
    roomCode,
    activeGame: 'lobby',
    mirrorMode: false,
    snowEnabled: true,
    soundMuted: false,
    showQR: false,
    contestants: DEFAULT_CONTESTANTS.map((c) => ({ ...c })),
    gameHistory: [],
    activePack: null,
    completedPacks: [],
    customTeams: [],
    scoreboardTab: 'championship',
    championshipSort: 'points',
    showNightLeaderboard: false,
    showTeamRoster: false,
    showRules: false,
    funOnly: false,
    scoreDisplayMode: 'both',
    buzzerLocked: false,
    activeBuzzer: null,
    buzzerQueue: [],
    allowedBuzzerIds: [],
    buzzerRestrictionLabel: '',
    timer: {
      running: false,
      secondsLeft: 0,
      totalSeconds: 0,
      visible: false,
      expired: false,
    },
    gameData: {},
    buzzInSoundUrl: '/sfx/preview/doorbell.mp3',
    lastSfx: null,
    confettiTrigger: 0,
    stateVersion: 0,
  };
}

/** @type {Map<string, { state: any, lastActive: number }>} */
const rooms = new Map();

function getOrCreateRoom(rawCode) {
  const roomCode = normalizeRoomCode(rawCode);
  let room = rooms.get(roomCode);
  if (!room) {
    room = {
      state: createInitialState(roomCode),
      lastActive: Date.now(),
    };
    rooms.set(roomCode, room);
  } else {
    room.lastActive = Date.now();
  }
  return { roomCode, room };
}

function broadcastToTVs(roomCode, event, payload) {
  const roomSockets = io.sockets.adapter.rooms.get(roomCode);
  if (!roomSockets) return;
  for (const socketId of roomSockets) {
    const s = io.sockets.sockets.get(socketId);
    if (s && (s.data.role === 'tv' || s.data.role === 'host')) {
      // Emit to TV clients (and host if in mirror mode or listening)
      if (s.data.role === 'tv') {
        s.emit(event, payload);
      }
    }
  }
}

io.on('connection', (socket) => {
  socket.emit('server:build', { buildId: SERVER_BUILD_ID });

  socket.on('tv:reload', ({ roomCode: rawCode } = {}) => {
    const roomCode = normalizeRoomCode(rawCode || socket.data.roomCode);
    broadcastToTVs(roomCode, 'tv:reload', { buildId: SERVER_BUILD_ID });
  });

  socket.on('room:join', ({ roomCode: rawCode, role = 'tv', hostState } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode);
    const prevRoom = socket.data.roomCode;
    if (prevRoom && prevRoom !== roomCode) {
      socket.leave(prevRoom);
    }

    socket.data.roomCode = roomCode;
    socket.data.role = role;
    socket.join(roomCode);

    // If the server room is brand-new (e.g. after a Railway restart/redeploy) and
    // the Host reconnects with a saved/live state (stateVersion > 0), hydrate the
    // server room from the Host instead of wiping everyone back to the Lobby!
    const serverVersion = Number(room.state.stateVersion) || 0;
    const incomingVersion =
      role === 'host' && hostState && typeof hostState === 'object'
        ? Number(hostState.stateVersion) || 0
        : 0;

    if (role === 'host' && serverVersion === 0 && incomingVersion > 0) {
      const base = createInitialState(roomCode);
      room.state = {
        ...base,
        ...hostState,
        roomCode,
        timer: {
          ...base.timer,
          ...(hostState.timer && typeof hostState.timer === 'object' ? hostState.timer : {}),
        },
        stateVersion: incomingVersion,
      };
      room.lastActive = Date.now();
      io.to(roomCode).emit('state:sync', room.state);
      return;
    }

    // Send full state sync to the joining client only (never overwrite existing room)
    socket.emit('state:sync', room.state);
  });

  socket.on('state:update', ({ roomCode: rawCode, patch } = {}) => {
    if (!patch || typeof patch !== 'object') return;
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);

    const nextVersion = (Number(room.state.stateVersion) || 0) + 1;
    const nextState = {
      ...room.state,
      ...patch,
      roomCode,
      stateVersion: nextVersion,
    };

    // Merge timer cleanly if partially provided
    if (patch.timer && typeof patch.timer === 'object') {
      nextState.timer = {
        ...room.state.timer,
        ...patch.timer,
      };
    }

    room.state = nextState;
    room.lastActive = Date.now();

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('sfx:play', ({ roomCode: rawCode, sfx } = {}) => {
    if (!sfx) return;
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    const sfxEvent = { sfx, id: Date.now() + Math.random() };
    room.state = {
      ...room.state,
      lastSfx: sfxEvent,
    };
    broadcastToTVs(roomCode, 'sfx:play', sfxEvent);
  });

  socket.on('confetti:trigger', ({ roomCode: rawCode } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    const triggerId = Date.now();
    room.state = {
      ...room.state,
      confettiTrigger: triggerId,
    };
    broadcastToTVs(roomCode, 'confetti:trigger', { id: triggerId });
  });

  socket.on('buzzer:press', ({ roomCode: rawCode, contestantId, contestantName, color } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    const resolvedId = String(contestantId || `guest-${Date.now()}`);

    // Face-Off buzzer gating: if allowedBuzzerIds is non-empty, only listed contestants may buzz
    if (
      Array.isArray(room.state.allowedBuzzerIds) &&
      room.state.allowedBuzzerIds.length > 0 &&
      !room.state.allowedBuzzerIds.includes(resolvedId)
    ) {
      return;
    }

    const event = {
      contestantId: resolvedId,
      contestantName: String(contestantName || 'Guest').trim().slice(0, 32),
      color: String(color || '#F5C542'),
      timestamp: Date.now(),
    };

    // Avoid duplicate buzzer entries in queue from same contestant
    const alreadyQueued = room.state.buzzerQueue.some(
      (b) => b.contestantId === event.contestantId
    );
    const nextQueue = alreadyQueued
      ? room.state.buzzerQueue
      : [...room.state.buzzerQueue, event];

    if (!room.state.buzzerLocked) {
      const sfxEvent = { sfx: 'buzzer', id: Date.now() + Math.random() };
      room.state = {
        ...room.state,
        buzzerLocked: true,
        activeBuzzer: event,
        buzzerQueue: nextQueue,
        lastSfx: sfxEvent,
        stateVersion: (Number(room.state.stateVersion) || 0) + 1,
      };
      io.to(roomCode).emit('state:sync', room.state);
      broadcastToTVs(roomCode, 'sfx:play', sfxEvent);
    } else if (!alreadyQueued) {
      room.state = {
        ...room.state,
        buzzerQueue: nextQueue,
        stateVersion: (Number(room.state.stateVersion) || 0) + 1,
      };
      io.to(roomCode).emit('state:sync', room.state);
    }
  });

  socket.on('buzzer:reset', ({ roomCode: rawCode } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    room.state = {
      ...room.state,
      buzzerLocked: false,
      activeBuzzer: null,
      buzzerQueue: [],
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };
    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('mystery:pickTile', ({ roomCode: rawCode, tileNum, contestantId, contestantName } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'mystery-scene') return;

    const num = Number(tileNum);
    if (!Number.isInteger(num) || num < 1 || num > 16) return;

    const mystery = room.state.gameData?.mysteryScene || {};
    if (mystery.phonePickEnabled === false || mystery.fullRevealed) return;

    const revealed = Array.isArray(mystery.revealedTiles) ? mystery.revealedTiles : [];
    if (revealed.includes(num)) return;

    const resolvedId = String(contestantId || '');
    const contestants = Array.isArray(room.state.contestants) ? room.state.contestants : [];

    // Resolve who is currently allowed to pick a tile
    let activePlayerId = null;
    let nextTurnPatch = {};

    if (mystery.playerMode === 'teams') {
      const t1 = Array.isArray(mystery.team1Ids) ? mystery.team1Ids : [];
      const t2 = Array.isArray(mystery.team2Ids) ? mystery.team2Ids : [];
      if (t1.length === 0 && t2.length === 0) return;

      let teamKey = mystery.activePickerTeam === 'team2' ? 'team2' : 'team1';
      if (teamKey === 'team1' && t1.length === 0) teamKey = 'team2';
      if (teamKey === 'team2' && t2.length === 0) teamKey = 'team1';

      const roster = teamKey === 'team1' ? t1 : t2;
      const rawIdx = teamKey === 'team1' ? Number(mystery.team1PickIdx) || 0 : Number(mystery.team2PickIdx) || 0;
      activePlayerId = roster[rawIdx % roster.length] || null;

      if (teamKey === 'team1') {
        nextTurnPatch = {
          team1PickIdx: t1.length > 0 ? (rawIdx + 1) % t1.length : 0,
          activePickerTeam: t2.length > 0 ? 'team2' : 'team1',
        };
      } else {
        nextTurnPatch = {
          team2PickIdx: t2.length > 0 ? (rawIdx + 1) % t2.length : 0,
          activePickerTeam: t1.length > 0 ? 'team1' : 'team2',
        };
      }
    } else {
      const activeList = contestants.filter((c) => c.active !== false);
      const pool = activeList.length > 0 ? activeList : contestants;
      if (pool.length === 0) return;
      const rawIdx = Number(mystery.soloPickIdx) || 0;
      activePlayerId = pool[rawIdx % pool.length]?.id || null;
      nextTurnPatch = {
        soloPickIdx: (rawIdx + 1) % pool.length,
      };
    }

    if (!activePlayerId || activePlayerId !== resolvedId) return;

    const nextRevealed = [...revealed, num];
    const pickerName = String(contestantName || 'Player').trim().slice(0, 32);
    const sfxEvent = { sfx: 'pop', id: Date.now() + Math.random() };

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        mysteryScene: {
          ...mystery,
          ...nextTurnPatch,
          revealedTiles: nextRevealed,
          fullRevealed: nextRevealed.length >= 16,
          lastPickedBy: `${pickerName} picked #${num}`,
        },
      },
      lastSfx: sfxEvent,
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
    broadcastToTVs(roomCode, 'sfx:play', sfxEvent);
  });

  socket.on('priceYear:submitGuess', ({ roomCode: rawCode, contestantId, guess } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'price-year') return;

    const priceYear = room.state.gameData?.priceYear || {};
    if (priceYear.revealed) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const sanitized = String(guess ?? '').replace(/[^0-9.]/g, '').slice(0, 12);

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        priceYear: {
          ...priceYear,
          guesses: {
            ...(priceYear.guesses || {}),
            [resolvedId]: sanitized,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('quickFire:selectOption', ({ roomCode: rawCode, contestantId, optionIndex } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'quick-fire') return;

    const quickFire = room.state.gameData?.quickFire || {};
    if (quickFire.answerRevealed) return;

    const resolvedId = String(contestantId || '').trim();
    const idx = Number(optionIndex);
    if (!resolvedId || !Number.isInteger(idx) || idx < 0 || idx > 3) return;

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        quickFire: {
          ...quickFire,
          selections: {
            ...(quickFire.selections || {}),
            [resolvedId]: idx,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('twoTruths:selectOption', ({ roomCode: rawCode, contestantId, optionIndex } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'two-truths') return;

    const twoTruths = room.state.gameData?.twoTruths || {};
    if (twoTruths.revealed) return;

    const resolvedId = String(contestantId || '').trim();
    const idx = Number(optionIndex);
    if (!resolvedId || !Number.isInteger(idx) || idx < 0 || idx > 2) return;

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        twoTruths: {
          ...twoTruths,
          selections: {
            ...(twoTruths.selections || {}),
            [resolvedId]: idx,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('charades:submitGuess', ({ roomCode: rawCode, contestantId, guess } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'charades') return;

    const charades = room.state.gameData?.charades || {};
    if (charades.wordRevealed || charades.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const sanitized = String(guess ?? '').trim().slice(0, 64);

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        charades: {
          ...charades,
          guesses: {
            ...(charades.guesses || {}),
            [resolvedId]: sanitized,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('charades:submitGoodVote', ({ roomCode: rawCode, contestantId, isGood, locked } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'charades') return;

    const charades = room.state.gameData?.charades || {};
    if (charades.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const nextLocked = { ...(charades.goodVotesLocked || {}) };
    if (locked === true) nextLocked[resolvedId] = true;
    else if (locked === false) delete nextLocked[resolvedId];

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        charades: {
          ...charades,
          goodIds: {
            ...(charades.goodIds || {}),
            [resolvedId]: Boolean(isGood),
          },
          goodVotesLocked: nextLocked,
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('fiveSecond:submitAnswer', ({ roomCode: rawCode, contestantId, answer } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'five-second') return;

    const fiveSecond = room.state.gameData?.fiveSecond || {};
    if (fiveSecond.answersRevealed || fiveSecond.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const sanitized = String(answer ?? '').trim().slice(0, 160);

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        fiveSecond: {
          ...fiveSecond,
          answers: {
            ...(fiveSecond.answers || {}),
            [resolvedId]: sanitized,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('fiveSecond:submitGoodVote', ({ roomCode: rawCode, contestantId, isGood, locked } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'five-second') return;

    const fiveSecond = room.state.gameData?.fiveSecond || {};
    if (fiveSecond.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const nextLocked = { ...(fiveSecond.goodVotesLocked || {}) };
    if (locked === true) nextLocked[resolvedId] = true;
    else if (locked === false) delete nextLocked[resolvedId];

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        fiveSecond: {
          ...fiveSecond,
          goodIds: {
            ...(fiveSecond.goodIds || {}),
            [resolvedId]: Boolean(isGood),
          },
          goodVotesLocked: nextLocked,
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('scattergories:submitAnswers', ({ roomCode: rawCode, contestantId, answers } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'scattergories') return;

    const scattergories = room.state.gameData?.scattergories || {};
    if (scattergories.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const list = Array.isArray(answers) ? answers.slice(0, 6) : [];
    const sanitized = Array.from({ length: 6 }, (_, i) =>
      String(list[i] ?? '').trim().slice(0, 48)
    );

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        scattergories: {
          ...scattergories,
          submissions: {
            ...(scattergories.submissions || {}),
            [resolvedId]: sanitized,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('scattergories:submitGoodVotes', ({ roomCode: rawCode, contestantId, goodIndices, locked } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'scattergories') return;

    const scattergories = room.state.gameData?.scattergories || {};
    if (scattergories.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const rawList = Array.isArray(goodIndices) ? goodIndices : [];
    const sanitized = Array.from(
      new Set(
        rawList
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 0 && n <= 5)
      )
    );

    const nextLocked = { ...(scattergories.goodVotesLocked || {}) };
    if (locked === true) nextLocked[resolvedId] = true;
    else if (locked === false) delete nextLocked[resolvedId];

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        scattergories: {
          ...scattergories,
          goodVotes: {
            ...(scattergories.goodVotes || {}),
            [resolvedId]: sanitized,
          },
          goodVotesLocked: nextLocked,
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('whoSaidIt:submitGuess', ({ roomCode: rawCode, contestantId, guess } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'who-said-it') return;

    const whoSaidIt = room.state.gameData?.whoSaidIt || {};
    if (whoSaidIt.answersRevealed || whoSaidIt.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const sanitized = String(guess ?? '').trim().slice(0, 64);

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        whoSaidIt: {
          ...whoSaidIt,
          guesses: {
            ...(whoSaidIt.guesses || {}),
            [resolvedId]: sanitized,
          },
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('whoSaidIt:submitGoodVote', ({ roomCode: rawCode, contestantId, isGood, locked } = {}) => {
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    if (room.state.activeGame !== 'who-said-it') return;

    const whoSaidIt = room.state.gameData?.whoSaidIt || {};
    if (whoSaidIt.roundScored) return;

    const resolvedId = String(contestantId || '').trim();
    if (!resolvedId) return;

    const nextLocked = { ...(whoSaidIt.goodVotesLocked || {}) };
    if (locked === true) nextLocked[resolvedId] = true;
    else if (locked === false) delete nextLocked[resolvedId];

    room.state = {
      ...room.state,
      gameData: {
        ...(room.state.gameData || {}),
        whoSaidIt: {
          ...whoSaidIt,
          goodVotes: {
            ...(whoSaidIt.goodVotes || {}),
            [resolvedId]: Boolean(isGood),
          },
          goodVotesLocked: nextLocked,
        },
      },
      stateVersion: (Number(room.state.stateVersion) || 0) + 1,
    };

    io.to(roomCode).emit('state:sync', room.state);
  });

  socket.on('contestant:join', ({ roomCode: rawCode, contestant } = {}) => {
    if (!contestant || !contestant.name) return;
    const { roomCode, room } = getOrCreateRoom(rawCode || socket.data.roomCode);
    const exists = room.state.contestants.some(
      (c) => c.id === contestant.id || c.name.toLowerCase() === String(contestant.name).trim().toLowerCase()
    );
    if (!exists) {
      const newContestant = {
        id: contestant.id || `player-${Date.now()}`,
        name: String(contestant.name).trim().slice(0, 28),
        score: 0,
        nightTotal: 0,
        color: contestant.color || '#F5C542',
        avatar: contestant.avatar || '🎁',
        streak: 0,
      };
      room.state = {
        ...room.state,
        contestants: [...room.state.contestants, newContestant],
        stateVersion: (Number(room.state.stateVersion) || 0) + 1,
      };
      io.to(roomCode).emit('state:sync', room.state);
    }
  });
});

// Prune stale rooms older than 12 hours every hour
setInterval(() => {
  const cutoff = Date.now() - 12 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.lastActive < cutoff) {
      rooms.delete(code);
    }
  }
}, 60 * 60 * 1000).unref();

// Serve production Vite build + SPA fallback
app.use(express.static(distDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io/')) {
    next();
    return;
  }
  res.sendFile(path.join(distDir, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('Build not found. Run `npm run build` first.');
    }
  });
});

server.listen(PORT, () => {
  console.log(`[Holiday Showtime Server] Listening on http://localhost:${PORT}`);
});
