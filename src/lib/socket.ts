import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ClientRole,
  Contestant,
  createInitialGameState,
  GameState,
  SoundEffect,
} from '../types/game';

const CHANNEL_PREFIX = 'xmas-2026-room-';
const HOST_STATE_STORAGE_PREFIX = 'xmas-2026-host-state-';

function getHostStorageKey(roomCode: string): string {
  return `${HOST_STATE_STORAGE_PREFIX}${normalizeRoomCode(roomCode)}`;
}

function loadSavedHostState(roomCode: string): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getHostStorageKey(roomCode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if ((parsed.stateVersion ?? 0) <= 0) return null;
    const base = createInitialGameState(roomCode);
    return {
      ...base,
      ...parsed,
      roomCode: normalizeRoomCode(roomCode),
      timer: {
        ...base.timer,
        ...(parsed.timer && typeof parsed.timer === 'object' ? parsed.timer : {}),
      },
      stateVersion: Number(parsed.stateVersion) || 1,
    };
  } catch {
    return null;
  }
}

function saveHostState(roomCode: string, state: GameState): void {
  if (typeof window === 'undefined') return;
  if ((state.stateVersion ?? 0) <= 0) return;
  try {
    window.localStorage.setItem(getHostStorageKey(roomCode), JSON.stringify(state));
  } catch {
    // Ignore quota / private browsing storage errors
  }
}

function getServerUrl(): string | undefined {
  if (import.meta.env.DEV) {
    const host =
      typeof window !== 'undefined' && window.location.hostname
        ? window.location.hostname
        : 'localhost';
    return `http://${host}:3001`;
  }
  return undefined; // Same origin in production
}

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    const url = getServerUrl();
    socketInstance = io(url, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
}

export function normalizeRoomCode(code?: string): string {
  const cleaned = String(code || 'XMAS')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  return cleaned || 'XMAS';
}

function getBroadcastChannel(roomCode: string): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  return new BroadcastChannel(`${CHANNEL_PREFIX}${normalizeRoomCode(roomCode)}`);
}

export function joinRoom(roomCode: string, role: ClientRole): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (!socket.connected) {
    socket.connect();
  }
  socket.emit('room:join', { roomCode: code, role });
}

export function updateRoomState(roomCode: string, patch: Partial<GameState>): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('state:update', { roomCode: code, patch });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({ type: 'state:patch', patch });
    bc.close();
  }
}

export function emitSfx(roomCode: string, sfx: SoundEffect): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('sfx:play', { roomCode: code, sfx });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({ type: 'sfx:play', sfx, id: Date.now() + Math.random() });
    bc.close();
  }
}

export function emitConfetti(roomCode: string): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('confetti:trigger', { roomCode: code });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({ type: 'confetti:trigger', id: Date.now() });
    bc.close();
  }
}

export function pressBuzzer(
  roomCode: string,
  payload: { contestantId: string; contestantName: string; color: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('buzzer:press', { roomCode: code, ...payload });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({
      type: 'buzzer:press',
      event: { ...payload, timestamp: Date.now() },
    });
    bc.close();
  }
}

export function pickMysteryTile(
  roomCode: string,
  payload: { tileNum: number; contestantId: string; contestantName: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('mystery:pickTile', { roomCode: code, ...payload });
  }
}

export function submitPriceYearGuess(
  roomCode: string,
  payload: { contestantId: string; guess: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('priceYear:submitGuess', { roomCode: code, ...payload });
  }
}

export function submitQuickFireSelection(
  roomCode: string,
  payload: { contestantId: string; optionIndex: number }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('quickFire:selectOption', { roomCode: code, ...payload });
  }
}

export function submitScattergoriesAnswers(
  roomCode: string,
  payload: { contestantId: string; answers: string[] }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('scattergories:submitAnswers', { roomCode: code, ...payload });
  }
}

export function submitScattergoriesGoodVotes(
  roomCode: string,
  payload: { contestantId: string; goodIndices: number[]; locked?: boolean }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('scattergories:submitGoodVotes', { roomCode: code, ...payload });
  }
}

export function submitTwoTruthsSelection(
  roomCode: string,
  payload: { contestantId: string; optionIndex: number }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('twoTruths:selectOption', { roomCode: code, ...payload });
  }
}

export function submitWhoSaidItGuess(
  roomCode: string,
  payload: { contestantId: string; guess: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('whoSaidIt:submitGuess', { roomCode: code, ...payload });
  }
}

export function submitWhoSaidItGoodVote(
  roomCode: string,
  payload: { contestantId: string; isGood: boolean; locked?: boolean }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('whoSaidIt:submitGoodVote', { roomCode: code, ...payload });
  }
}

export function submitCharadesGuess(
  roomCode: string,
  payload: { contestantId: string; guess: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('charades:submitGuess', { roomCode: code, ...payload });
  }
}

export function submitCharadesGoodVote(
  roomCode: string,
  payload: { contestantId: string; isGood: boolean; locked?: boolean }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('charades:submitGoodVote', { roomCode: code, ...payload });
  }
}

export function submitFiveSecondAnswer(
  roomCode: string,
  payload: { contestantId: string; answer: string }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('fiveSecond:submitAnswer', { roomCode: code, ...payload });
  }
}

export function submitFiveSecondGoodVote(
  roomCode: string,
  payload: { contestantId: string; isGood: boolean; locked?: boolean }
): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('fiveSecond:submitGoodVote', { roomCode: code, ...payload });
  }
}

export function resetBuzzer(roomCode: string): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('buzzer:reset', { roomCode: code });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({ type: 'buzzer:reset' });
    bc.close();
  }
}

export function joinAsContestant(roomCode: string, contestant: Contestant): void {
  const code = normalizeRoomCode(roomCode);
  const socket = getSocket();
  if (socket.connected) {
    socket.emit('contestant:join', { roomCode: code, contestant });
  }
  const bc = getBroadcastChannel(code);
  if (bc) {
    bc.postMessage({ type: 'contestant:join', contestant });
    bc.close();
  }
}

interface UseRoomSyncOptions {
  onSfx?: (sfx: SoundEffect) => void;
  onConfetti?: () => void;
}

export function useRoomSync(
  rawRoomCode: string,
  role: ClientRole,
  options?: UseRoomSyncOptions
) {
  const roomCode = normalizeRoomCode(rawRoomCode);
  const [state, setState] = useState<GameState>(() =>
    role === 'host'
      ? loadSavedHostState(roomCode) ?? createInitialGameState(roomCode)
      : createInitialGameState(roomCode)
  );
  const [connected, setConnected] = useState<boolean>(() => getSocket().connected);

  const onSfxRef = useRef(options?.onSfx);
  const onConfettiRef = useRef(options?.onConfetti);
  onSfxRef.current = options?.onSfx;
  onConfettiRef.current = options?.onConfetti;

  const stateRef = useRef(state);
  stateRef.current = state;

  const lastSfxIdRef = useRef<number | null>(null);
  const lastConfettiIdRef = useRef<number>(0);

  useEffect(() => {
    const initial =
      role === 'host'
        ? loadSavedHostState(roomCode) ?? createInitialGameState(roomCode)
        : createInitialGameState(roomCode);
    setState(initial);
    stateRef.current = initial;

    const socket = getSocket();

    const emitJoin = () => {
      if (role === 'host') {
        const current = stateRef.current;
        const candidate =
          (current.stateVersion ?? 0) > 0 ? current : loadSavedHostState(roomCode);
        if (candidate && (candidate.stateVersion ?? 0) > 0) {
          socket.emit('room:join', { roomCode, role, hostState: candidate });
          return;
        }
      }
      socket.emit('room:join', { roomCode, role });
    };

    const handleConnect = () => {
      setConnected(true);
      emitJoin();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleStateSync = (incoming: GameState) => {
      if (!incoming || normalizeRoomCode(incoming.roomCode) !== roomCode) return;
      const incomingVersion = incoming.stateVersion ?? 0;
      const localVersion = stateRef.current.stateVersion ?? 0;

      // Guard against a fresh/restarted server room (stateVersion === 0) snapping
      // an active Host or TV back to the Lobby before the Host re-hydrates the room.
      if (incomingVersion === 0 && localVersion > 0) {
        if (role === 'host') {
          socket.emit('room:join', { roomCode, role, hostState: stateRef.current });
        }
        return;
      }

      setState(incoming);
      stateRef.current = incoming;
      if (role === 'host' && incomingVersion > 0) {
        saveHostState(roomCode, incoming);
      }
    };

    const handleSfx = (payload: { sfx: SoundEffect; id?: number }) => {
      if (!payload?.sfx) return;
      if (payload.id && payload.id === lastSfxIdRef.current) return;
      if (payload.id) lastSfxIdRef.current = payload.id;
      onSfxRef.current?.(payload.sfx);
    };

    const handleConfetti = (payload?: { id?: number }) => {
      const id = payload?.id || Date.now();
      if (id === lastConfettiIdRef.current) return;
      lastConfettiIdRef.current = id;
      onConfettiRef.current?.();
    };

    let initialBuildId: string | null = null;
    const handleServerBuild = (payload?: { buildId?: string }) => {
      const incomingId = payload?.buildId;
      if (!incomingId) return;
      if (!initialBuildId) {
        initialBuildId = incomingId;
        return;
      }
      if (incomingId !== initialBuildId && role !== 'host' && typeof window !== 'undefined') {
        window.location.reload();
      }
    };

    const handleTvReload = () => {
      if (role === 'tv' && typeof window !== 'undefined') {
        window.location.reload();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('state:sync', handleStateSync);
    socket.on('sfx:play', handleSfx);
    socket.on('confetti:trigger', handleConfetti);
    socket.on('server:build', handleServerBuild);
    socket.on('tv:reload', handleTvReload);

    if (socket.connected) {
      setConnected(true);
      emitJoin();
    } else {
      socket.connect();
    }

    const handleWakeSync = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (socket.connected) {
        emitJoin();
      } else {
        socket.connect();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleWakeSync);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleWakeSync);
      window.addEventListener('online', handleWakeSync);
    }

    // Offline / same-browser BroadcastChannel fallback
    const bc = getBroadcastChannel(roomCode);
    if (bc) {
      bc.onmessage = (ev: MessageEvent) => {
        const msg = ev.data;
        if (!msg || typeof msg !== 'object') return;
        // Only apply BroadcastChannel state mutations when socket is disconnected
        if (!socket.connected) {
          if (msg.type === 'state:patch' && msg.patch) {
            setState((prev) => {
              const next: GameState = {
                ...prev,
                ...msg.patch,
                timer: msg.patch.timer ? { ...prev.timer, ...msg.patch.timer } : prev.timer,
                stateVersion: (prev.stateVersion ?? 0) + 1,
              };
              if (role === 'host') saveHostState(roomCode, next);
              return next;
            });
          } else if (msg.type === 'state:full' && msg.state && role !== 'host') {
            const incomingVersion = msg.state.stateVersion ?? 0;
            if (incomingVersion > 0 || (stateRef.current.stateVersion ?? 0) === 0) {
              setState(msg.state);
            }
          } else if (
            msg.type === 'state:request' &&
            role === 'host' &&
            (stateRef.current.stateVersion ?? 0) > 0
          ) {
            bc.postMessage({ type: 'state:full', state: stateRef.current });
          } else if (msg.type === 'buzzer:press' && msg.event) {
            setState((prev) => {
              if (
                Array.isArray(prev.allowedBuzzerIds) &&
                prev.allowedBuzzerIds.length > 0 &&
                !prev.allowedBuzzerIds.includes(msg.event.contestantId)
              ) {
                return prev;
              }
              const already = prev.buzzerQueue.some(
                (b) => b.contestantId === msg.event.contestantId
              );
              const queue = already ? prev.buzzerQueue : [...prev.buzzerQueue, msg.event];
              if (!prev.buzzerLocked) {
                onSfxRef.current?.('buzzer');
                return {
                  ...prev,
                  buzzerLocked: true,
                  activeBuzzer: msg.event,
                  buzzerQueue: queue,
                  stateVersion: (prev.stateVersion ?? 0) + 1,
                };
              }
              return { ...prev, buzzerQueue: queue };
            });
          } else if (msg.type === 'buzzer:reset') {
            setState((prev) => ({
              ...prev,
              buzzerLocked: false,
              activeBuzzer: null,
              buzzerQueue: [],
              stateVersion: (prev.stateVersion ?? 0) + 1,
            }));
          } else if (msg.type === 'contestant:join' && msg.contestant) {
            setState((prev) => {
              if (prev.contestants.some((c) => c.id === msg.contestant.id)) return prev;
              return {
                ...prev,
                contestants: [...prev.contestants, msg.contestant],
                stateVersion: (prev.stateVersion ?? 0) + 1,
              };
            });
          } else if (msg.type === 'sfx:play' && msg.sfx) {
            handleSfx({ sfx: msg.sfx, id: msg.id });
          } else if (msg.type === 'confetti:trigger') {
            handleConfetti({ id: msg.id });
          }
        }
      };

      if (!socket.connected && role !== 'host') {
        bc.postMessage({ type: 'state:request' });
      }
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('state:sync', handleStateSync);
      socket.off('sfx:play', handleSfx);
      socket.off('confetti:trigger', handleConfetti);
      socket.off('server:build', handleServerBuild);
      socket.off('tv:reload', handleTvReload);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleWakeSync);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWakeSync);
        window.removeEventListener('online', handleWakeSync);
      }
      bc?.close();
    };
  }, [roomCode, role]);

  const updateState = useCallback(
    (patch: Partial<GameState>) => {
      setState((prev) => {
        const next: GameState = {
          ...prev,
          ...patch,
          timer: patch.timer ? { ...prev.timer, ...patch.timer } : prev.timer,
          stateVersion: (prev.stateVersion ?? 0) + 1,
        };
        stateRef.current = next;
        if (role === 'host') {
          saveHostState(roomCode, next);
        }
        return next;
      });
      updateRoomState(roomCode, patch);
    },
    [roomCode, role]
  );

  const playSfx = useCallback(
    (sfx: SoundEffect) => {
      emitSfx(roomCode, sfx);
    },
    [roomCode]
  );

  const triggerConfetti = useCallback(() => {
    emitConfetti(roomCode);
  }, [roomCode]);

  const sendBuzz = useCallback(
    (payload: { contestantId: string; contestantName: string; color: string }) => {
      pressBuzzer(roomCode, payload);
    },
    [roomCode]
  );

  const clearBuzzers = useCallback(() => {
    resetBuzzer(roomCode);
  }, [roomCode]);

  const addContestant = useCallback(
    (contestant: Contestant) => {
      joinAsContestant(roomCode, contestant);
    },
    [roomCode]
  );

  const sendPickMysteryTile = useCallback(
    (payload: { tileNum: number; contestantId: string; contestantName: string }) => {
      pickMysteryTile(roomCode, payload);
    },
    [roomCode]
  );

  const sendPriceYearGuess = useCallback(
    (payload: { contestantId: string; guess: string }) => {
      submitPriceYearGuess(roomCode, payload);
    },
    [roomCode]
  );

  const sendQuickFireSelection = useCallback(
    (payload: { contestantId: string; optionIndex: number }) => {
      submitQuickFireSelection(roomCode, payload);
    },
    [roomCode]
  );

  const sendScattergoriesAnswers = useCallback(
    (payload: { contestantId: string; answers: string[] }) => {
      submitScattergoriesAnswers(roomCode, payload);
    },
    [roomCode]
  );

  const sendScattergoriesGoodVotes = useCallback(
    (payload: { contestantId: string; goodIndices: number[]; locked?: boolean }) => {
      submitScattergoriesGoodVotes(roomCode, payload);
    },
    [roomCode]
  );

  const sendTwoTruthsSelection = useCallback(
    (payload: { contestantId: string; optionIndex: number }) => {
      submitTwoTruthsSelection(roomCode, payload);
    },
    [roomCode]
  );

  const sendWhoSaidItGuess = useCallback(
    (payload: { contestantId: string; guess: string }) => {
      submitWhoSaidItGuess(roomCode, payload);
    },
    [roomCode]
  );

  const sendWhoSaidItGoodVote = useCallback(
    (payload: { contestantId: string; isGood: boolean; locked?: boolean }) => {
      submitWhoSaidItGoodVote(roomCode, payload);
    },
    [roomCode]
  );

  const sendCharadesGuess = useCallback(
    (payload: { contestantId: string; guess: string }) => {
      submitCharadesGuess(roomCode, payload);
    },
    [roomCode]
  );

  const sendCharadesGoodVote = useCallback(
    (payload: { contestantId: string; isGood: boolean; locked?: boolean }) => {
      submitCharadesGoodVote(roomCode, payload);
    },
    [roomCode]
  );

  const sendFiveSecondAnswer = useCallback(
    (payload: { contestantId: string; answer: string }) => {
      submitFiveSecondAnswer(roomCode, payload);
    },
    [roomCode]
  );

  const sendFiveSecondGoodVote = useCallback(
    (payload: { contestantId: string; isGood: boolean; locked?: boolean }) => {
      submitFiveSecondGoodVote(roomCode, payload);
    },
    [roomCode]
  );

  return {
    roomCode,
    state,
    connected,
    updateState,
    playSfx,
    triggerConfetti,
    pressBuzzer: sendBuzz,
    resetBuzzer: clearBuzzers,
    joinContestant: addContestant,
    pickMysteryTile: sendPickMysteryTile,
    submitPriceYearGuess: sendPriceYearGuess,
    submitQuickFireSelection: sendQuickFireSelection,
    submitScattergoriesAnswers: sendScattergoriesAnswers,
    submitScattergoriesGoodVotes: sendScattergoriesGoodVotes,
    submitTwoTruthsSelection: sendTwoTruthsSelection,
    submitCharadesGuess: sendCharadesGuess,
    submitCharadesGoodVote: sendCharadesGoodVote,
    submitFiveSecondAnswer: sendFiveSecondAnswer,
    submitFiveSecondGoodVote: sendFiveSecondGoodVote,
    submitWhoSaidItGuess: sendWhoSaidItGuess,
    submitWhoSaidItGoodVote: sendWhoSaidItGoodVote,
  };
}
