export interface LeaderboardEntry {
  name: string;
  score: number;
  coins: number;
  date: string;
}

export interface UpsertResult {
  entries: LeaderboardEntry[];
  status: 'new_player' | 'new_best' | 'kept_best';
  previousBest: number | null;
  activeBest: number;
}

export const LEADERBOARD_KEY = 'sarhan_mario_runner_scores_v1';
export const LAST_PLAYER_KEY = 'sarhan_mario_runner_player_v1';

/**
 * Normalizes a list so each player (case-insensitive) appears only ONCE
 * with their highest score ever achieved.
 */
export function deduplicateByBestScore(raw: LeaderboardEntry[]): LeaderboardEntry[] {
  const bestMap = new Map<string, LeaderboardEntry>();
  for (const entry of raw) {
    const cleanName = (entry.name || 'Player').trim().slice(0, 18) || 'Player';
    const key = cleanName.toLowerCase();
    const existing = bestMap.get(key);
    if (
      !existing ||
      entry.score > existing.score ||
      (entry.score === existing.score && entry.coins > existing.coins)
    ) {
      bestMap.set(key, {
        ...entry,
        name: cleanName,
      });
    }
  }
  return Array.from(bestMap.values()).sort(
    (a, b) => b.score - a.score || b.coins - a.coins
  );
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const deduped = deduplicateByBestScore(parsed);
    return deduped;
  } catch {
    return [];
  }
}

export function saveLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Upserts a player's score keeping strictly the HIGHER score for the same name
 * (e.g. if "Sarhan" already has 850 and later scores 420, 850 is kept; if 960, updated to 960).
 */
export function upsertPlayerScore(
  name: string,
  score: number,
  coins: number
): UpsertResult {
  const cleanName = (name || 'Player').trim().slice(0, 18) || 'Player';
  const key = cleanName.toLowerCase();
  const current = loadLeaderboard();
  const existing = current.find((e) => e.name.toLowerCase() === key);

  const today = new Date().toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (!existing) {
    const next = deduplicateByBestScore([
      ...current,
      { name: cleanName, score, coins, date: today },
    ]);
    saveLeaderboard(next);
    return {
      entries: next,
      status: 'new_player',
      previousBest: null,
      activeBest: score,
    };
  }

  if (score > existing.score) {
    const next = deduplicateByBestScore(
      current.map((e) =>
        e.name.toLowerCase() === key
          ? { name: cleanName, score, coins, date: today }
          : e
      )
    );
    saveLeaderboard(next);
    return {
      entries: next,
      status: 'new_best',
      previousBest: existing.score,
      activeBest: score,
    };
  }

  // Score is lower or equal -> keep the existing higher score!
  return {
    entries: current,
    status: 'kept_best',
    previousBest: existing.score,
    activeBest: existing.score,
  };
}

export function clearLeaderboard(): void {
  saveLeaderboard([]);
}
