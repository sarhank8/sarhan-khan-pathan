import { useMemo, useState } from 'react';
import { Gamepad2, Search, Trash2, Trophy } from 'lucide-react';
import { LeaderboardEntry, clearLeaderboard } from '../../lib/leaderboard';
import { CoinSprite } from './PixelSprites';

interface LeaderboardPageProps {
  entries: LeaderboardEntry[];
  onEntriesChange: (next: LeaderboardEntry[]) => void;
  onPlayMario: () => void;
}

export default function LeaderboardPage({
  entries,
  onEntriesChange,
  onPlayMario,
}: LeaderboardPageProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.name.toLowerCase().includes(q));
  }, [entries, search]);

  const topThree = entries.slice(0, 3);

  const handleClear = () => {
    clearLeaderboard();
    onEntriesChange([]);
  };

  return (
    <section className="world-sunset-courtyard min-h-[calc(100vh-4rem)] py-12 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="font-pixel text-[10px] text-[#BE123C]">
              HALL OF FAME · HIGHEST SCORE KEPT
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A]">
              Mario Runner Leaderboard
            </h1>
            <p className="text-sm text-[#334155] max-w-xl leading-relaxed">
              Each player appears once with their all-time best score in this browser. Playing again only updates your row when you beat your previous high score.
            </p>
          </div>

          <button
            type="button"
            onClick={onPlayMario}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold rounded-lg bg-[#E52521] text-white border-2 border-[#0F172A] shadow-[0_4px_0_#0F172A] hover:-translate-y-0.5 transition-transform whitespace-nowrap shrink-0"
          >
            <Gamepad2 className="w-4 h-4 text-[#FBD000]" />
            Play Mario
          </button>
        </div>

        {/* Top 3 Podium */}
        {topThree.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-end">
            {[
              { slot: 1, entry: topThree[0], bg: 'bg-[#FBD000] text-[#0F172A]', label: '1ST PLACE', sub: 'text-[#78350F]', pad: 'sm:py-8' },
              { slot: 2, entry: topThree[1], bg: 'bg-[#1D4ED8] text-white', label: '2ND PLACE', sub: 'text-[#DBEAFE]', pad: 'sm:py-6' },
              { slot: 3, entry: topThree[2], bg: 'bg-[#047857] text-white', label: '3RD PLACE', sub: 'text-[#D1FAE5]', pad: 'sm:py-5' },
            ].map(
              (p) =>
                p.entry && (
                  <div
                    key={p.slot}
                    className={`rounded-2xl p-6 arcade-card ${p.bg} ${p.pad} text-center space-y-2 ${
                      p.slot === 1 ? 'sm:order-2' : p.slot === 2 ? 'sm:order-1' : 'sm:order-3'
                    }`}
                  >
                    <div className={`font-pixel text-[10px] ${p.sub}`}>{p.label}</div>
                    <div className="font-display text-2xl font-bold truncate">
                      {p.entry.name}
                    </div>
                    <div className="font-mono tabular-nums text-3xl font-bold">
                      {p.entry.score}
                    </div>
                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${p.sub}`}>
                      <CoinSprite className="w-3.5 h-4" />
                      {p.entry.coins} coins · {p.entry.date}
                    </div>
                  </div>
                )
            )}
          </div>
        )}

        {/* Full Ranked Table */}
        <div className="rounded-2xl bg-white overflow-hidden arcade-card">
          <div className="px-5 py-4 border-b-2 border-[#0F172A] bg-[#1E1B4B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 font-pixel text-[10px] text-[#FBD000]">
              <Trophy className="w-4 h-4 shrink-0" />
              ALL PLAYERS ({entries.length})
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Find player..."
                  className="rounded-md bg-white/10 border border-white/25 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#CBD5E1] focus:outline-none focus:border-[#FBD000]"
                />
              </div>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-white/25 bg-white/10 text-white hover:bg-[#E52521] hover:border-[#E52521] transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {entries.length === 0 ? (
            <div className="px-6 py-14 text-center space-y-4">
              <div className="font-display text-xl font-bold text-[#0F172A]">
                No scores yet
              </div>
              <p className="text-sm text-[#475569] max-w-sm mx-auto">
                Enter your name in Play Mario and finish your first run to claim the #1 spot on this leaderboard.
              </p>
              <button
                type="button"
                onClick={onPlayMario}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#047857] text-white border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A]"
              >
                <Gamepad2 className="w-4 h-4" />
                Start First Run
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#64748B]">
              No players match &ldquo;{search}&rdquo;.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3 font-semibold w-16">Rank</th>
                    <th className="px-5 py-3 font-semibold">Player</th>
                    <th className="px-5 py-3 font-semibold text-right">Coins</th>
                    <th className="px-5 py-3 font-semibold text-right">Best Score</th>
                    <th className="px-5 py-3 font-semibold text-right hidden sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filtered.map((entry) => {
                    const rank = entries.findIndex(
                      (e) => e.name.toLowerCase() === entry.name.toLowerCase()
                    ) + 1;
                    return (
                      <tr key={entry.name.toLowerCase()} className="hover:bg-[#FFFBEB] transition-colors">
                        <td className="px-5 py-3.5 font-mono tabular-nums font-bold text-[#475569]">
                          #{rank}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                          {entry.name}
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums text-right text-[#B45309] font-semibold">
                          {entry.coins}
                        </td>
                        <td className="px-5 py-3.5 font-mono tabular-nums text-right font-bold text-[#0F172A]">
                          {entry.score}
                        </td>
                        <td className="px-5 py-3.5 text-right text-xs text-[#64748B] hidden sm:table-cell">
                          {entry.date}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
