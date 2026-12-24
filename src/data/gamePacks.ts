import type { GameId } from '../types/game';
import { PRICE_YEAR_PACKS } from './priceAndYear';
import { EMOJI_PUZZLES } from './wordPuzzles';
import { FINISH_THE_LYRIC_ITEMS, NAME_THAT_TUNE_ITEMS } from './musicTrivia';
import { QUICK_FIRE_QUESTIONS } from './quickFire';
import {
  CHARADES_PROMPTS,
  FIVE_SECOND_PROMPTS,
  SCATTERGORIES_LISTS,
  TWO_TRUTHS_ITEMS,
  WHO_SAID_IT_QUOTES,
} from './partyExtras';

export interface GamePack {
  id: string;
  title: string;
  itemIds: string[];
}

function buildChunks(
  prefix: string,
  label: string,
  emoji: string,
  items: { id: string; theme?: string }[],
  size = 4
): GamePack[] {
  const packs: GamePack[] = [];
  for (let i = 0; i < items.length; i += size) {
    const slice = items.slice(i, i + size);
    const packNum = Math.floor(i / size) + 1;
    const xmasCount = slice.filter((x) => x.theme === 'christmas').length;
    const tag =
      xmasCount === slice.length
        ? 'Xmas'
        : xmasCount === 0
        ? 'General'
        : 'Mixed';
    packs.push({
      id: `${prefix}-${packNum}`,
      title: `${emoji} ${label} #${packNum} (${slice.length}) · ${tag}`,
      itemIds: slice.map((x) => x.id),
    });
  }
  return packs;
}

export function getPacksForGame(
  gameId: GameId,
  gameData?: Record<string, any>
): GamePack[] {
  switch (gameId) {
    case 'price-year':
      return PRICE_YEAR_PACKS;
    case 'emoji-rebus':
      return buildChunks('ep-pack', 'Emoji Pack', '😎', EMOJI_PUZZLES, 4);
    case 'music-trivia': {
      const subMode = gameData?.musicTrivia?.subMode === 'lyric' ? 'lyric' : 'tune';
      return subMode === 'lyric'
        ? buildChunks('ftl-pack', 'Lyric Pack', '🎤', FINISH_THE_LYRIC_ITEMS, 4)
        : buildChunks('ntt-pack', 'Tune Pack', '🎵', NAME_THAT_TUNE_ITEMS, 4);
    }
    case 'quick-fire':
      return buildChunks('qf-pack', 'Quick-Fire', '⚡', QUICK_FIRE_QUESTIONS, 4);
    case 'five-second':
      return buildChunks('fs-pack', '5-Second', '⏱️', FIVE_SECOND_PROMPTS, 4);
    case 'charades':
      return buildChunks('ch-pack', 'Charades', '🎭', CHARADES_PROMPTS, 4);
    case 'who-said-it':
      return buildChunks('wsi-pack', 'Quotes', '💬', WHO_SAID_IT_QUOTES, 4);
    case 'scattergories':
      return buildChunks('sc-pack', 'Categories', '📝', SCATTERGORIES_LISTS, 4);
    case 'two-truths':
      return buildChunks('tt-pack', 'Two Truths', '🕵️', TWO_TRUTHS_ITEMS, 4);
    default:
      return [];
  }
}

export function getSelectedPackItemIds(
  gameData: Record<string, any> | undefined,
  gameId: GameId
): string[] | null {
  const bucket = gameData?.universalMatch?.[gameId];
  const selectedIds: string[] = Array.isArray(bucket?.selectedPackIds)
    ? bucket.selectedPackIds
    : [];
  if (selectedIds.length === 0) return null;

  const packs = getPacksForGame(gameId, gameData);
  const byId = new Map(packs.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const combined: string[] = [];
  for (const pid of selectedIds) {
    const pack = byId.get(pid);
    if (!pack) continue;
    for (const itemId of pack.itemIds) {
      if (!seen.has(itemId)) {
        seen.add(itemId);
        combined.push(itemId);
      }
    }
  }
  return combined.length > 0 ? combined : null;
}
