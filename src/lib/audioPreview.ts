const previewCache = new Map<string, string | null>();
let activeAudio: HTMLAudioElement | null = null;
let activeQuery: string | null = null;
let activePauseTimer: number | null = null;

function clearPauseTimer(): void {
  if (activePauseTimer !== null) {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
}

export async function fetchSongPreviewUrl(query: string): Promise<string | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;
  if (previewCache.has(key)) {
    return previewCache.get(key) ?? null;
  }

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      query
    )}&media=music&entity=song&limit=1`;
    const res = await fetch(url);
    if (!res.ok) {
      previewCache.set(key, null);
      return null;
    }
    const data = await res.json();
    const previewUrl =
      typeof data?.results?.[0]?.previewUrl === 'string'
        ? data.results[0].previewUrl
        : null;
    previewCache.set(key, previewUrl);
    return previewUrl;
  } catch {
    return null;
  }
}

export function pauseSongPreview(): void {
  clearPauseTimer();
  if (activeAudio) {
    try {
      activeAudio.pause();
    } catch {
      // ignore
    }
  }
}

export function stopSongPreview(): void {
  clearPauseTimer();
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  activeQuery = null;
}

export async function playSongPreview(
  query: string,
  onEnded?: () => void,
  maxSeconds?: number,
  onAutoPaused?: () => void
): Promise<'playing' | 'not-found' | 'error'> {
  stopSongPreview();
  const url = await fetchSongPreviewUrl(query);
  if (!url) return 'not-found';

  try {
    const audio = new Audio(url);
    audio.volume = 0.85;
    activeAudio = audio;
    activeQuery = query;
    audio.addEventListener('ended', () => {
      if (activeAudio === audio) {
        clearPauseTimer();
        activeAudio = null;
        activeQuery = null;
      }
      onEnded?.();
    });
    await audio.play();
    if (typeof maxSeconds === 'number' && maxSeconds > 0) {
      activePauseTimer = window.setTimeout(() => {
        if (activeAudio === audio && !audio.paused) {
          audio.pause();
          activePauseTimer = null;
          onAutoPaused?.();
        }
      }, maxSeconds * 1000);
    }
    return 'playing';
  } catch {
    if (activeQuery === query) {
      clearPauseTimer();
      activeAudio = null;
      activeQuery = null;
    }
    return 'error';
  }
}

export async function resumeSongPreview(
  query: string,
  onEnded?: () => void
): Promise<'playing' | 'not-found' | 'error'> {
  clearPauseTimer();
  if (activeAudio && activeQuery === query) {
    try {
      await activeAudio.play();
      return 'playing';
    } catch {
      // fall through to fresh play if browser rejected resume
    }
  }
  return playSongPreview(query, onEnded);
}
