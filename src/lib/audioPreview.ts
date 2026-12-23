const previewCache = new Map<string, string | null>();
let activeAudio: HTMLAudioElement | null = null;
let activeQuery: string | null = null;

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

export function stopSongPreview(): void {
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
  onEnded?: () => void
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
        activeAudio = null;
        activeQuery = null;
      }
      onEnded?.();
    });
    await audio.play();
    return 'playing';
  } catch {
    if (activeQuery === query) {
      activeAudio = null;
      activeQuery = null;
    }
    return 'error';
  }
}
