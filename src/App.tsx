import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Gamepad2,
  GitMerge,
  Globe,
  Mail,
  RefreshCw,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  EDUCATION,
  LANGUAGE_BLOCKS,
  OPEN_SOURCE_CONTRIBUTIONS,
  ORIGINAL_PORTRAIT_URL,
  PIXEL_PORTRAIT_URL,
  PROFILE,
  ProjectFilter,
  RESUME_URL,
  SKILL_GROUPS,
  UNIFIED_PROJECTS,
  UnifiedProject,
} from './data/portfolio';
import ResumeModal from './components/ResumeModal';
import {
  CloudSprite,
  CoinSprite,
  FlagpoleSprite,
  QuestionBlockButton,
  WarpPipeSprite,
} from './components/mario/PixelSprites';
import ScrollWorldTrack from './components/mario/ScrollWorldTrack';
import EndlessMarioGame from './components/mario/EndlessMarioGame';
import LeaderboardPage from './components/mario/LeaderboardPage';
import { LeaderboardEntry, loadLeaderboard } from './lib/leaderboard';
import {
  LiveGitHubPR,
  LiveGitHubRepo,
  fetchAllGitHubPRs,
  fetchAllGitHubRepos,
  fetchRepoReadmeSummary,
  isExcludedRepo,
} from './lib/githubApi';
import { playCoinSound, playPipeSound } from './lib/retroAudio';

type AppPage = 'portfolio' | 'play' | 'leaderboard';

const OPEN_GMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  PROFILE.email
)}&su=${encodeURIComponent('Connecting from your portfolio')}`;

const EXTRA_CARD_THEMES = [
  { pipeColor: 'green' as const, headerBg: 'bg-[#047857] text-white', headerSub: 'text-[#D1FAE5]', accentText: 'text-[#047857]' },
  { pipeColor: 'blue' as const, headerBg: 'bg-[#1D4ED8] text-white', headerSub: 'text-[#DBEAFE]', accentText: 'text-[#1D4ED8]' },
  { pipeColor: 'rose' as const, headerBg: 'bg-[#BE123C] text-white', headerSub: 'text-[#FFE4E6]', accentText: 'text-[#BE123C]' },
  { pipeColor: 'gold' as const, headerBg: 'bg-[#6D28D9] text-white', headerSub: 'text-[#EDE9FE]', accentText: 'text-[#6D28D9]' },
];

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function App() {
  const [page, setPage] = useState<AppPage>('portfolio');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all');
  const [prFilter, setPrFilter] = useState<'all' | 'merged' | 'open' | 'closed'>('all');
  const [resumeOpen, setResumeOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [gamePlaying, setGamePlaying] = useState(false);
  const [portraitMode, setPortraitMode] = useState<'pixel' | 'photo'>('pixel');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [hitBlocks, setHitBlocks] = useState<Set<string>>(() => new Set());
  const [collectedCoins, setCollectedCoins] = useState<Set<string>>(() => new Set());
  const [reachedFinish, setReachedFinish] = useState(false);
  const [activeBlockNote, setActiveBlockNote] = useState<string>(
    'Click any ? block to see my languages & frameworks — scroll to move Mario!'
  );

  // Live GitHub sync state
  const [livePRs, setLivePRs] = useState<LiveGitHubPR[]>([]);
  const [prSource, setPrSource] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [liveRepos, setLiveRepos] = useState<LiveGitHubRepo[]>([]);
  const [readmeSummaries, setReadmeSummaries] = useState<Record<string, string>>({});
  const [syncing, setSyncing] = useState<boolean>(false);

  const syncGitHub = useCallback(async (force = false) => {
    setSyncing(true);
    const [prRes, repoRes] = await Promise.all([
      fetchAllGitHubPRs(force),
      fetchAllGitHubRepos(force),
    ]);
    if (prRes.source === 'live' && prRes.prs.length > 0) {
      setLivePRs(prRes.prs);
      setPrSource('live');
    } else {
      setPrSource('fallback');
    }
    if (repoRes.source === 'live') {
      const cleaned = repoRes.repos.filter((r) => !isExcludedRepo(r.name));
      setLiveRepos(cleaned);

      // Pull short README summaries for all non-fork public repositories
      const toFetch = cleaned.filter((r) => !r.fork).slice(0, 18);
      const summaryEntries = await Promise.all(
        toFetch.map(async (r) => {
          const s = await fetchRepoReadmeSummary(r.fullName);
          return s ? ([r.fullName.toLowerCase(), s] as const) : null;
        })
      );
      const nextMap: Record<string, string> = {};
      summaryEntries.forEach((entry) => {
        if (entry) nextMap[entry[0]] = entry[1];
      });
      setReadmeSummaries((prev) => ({ ...prev, ...nextMap }));
    }
    setSyncing(false);
  }, []);

  useEffect(() => {
    syncGitHub(false);
  }, [syncGitHub]);

  const coinCount = hitBlocks.size + collectedCoins.size;
  const score = coinCount * 100 + (reachedFinish ? 500 : 0);

  const navigateToPage = (nextPage: AppPage) => {
    playPipeSound(soundEnabled);
    setPage(nextPage);
    if (nextPage === 'leaderboard') {
      setLeaderboard(loadLeaderboard());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSection = (sectionId: string) => {
    if (page !== 'portfolio') {
      setPage('portfolio');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCoinCollected = useCallback((id: string) => {
    setCollectedCoins((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleReachFinish = useCallback(() => {
    setReachedFinish(true);
  }, []);

  const handleHitHeroBlock = (block: (typeof LANGUAGE_BLOCKS)[number]) => {
    playCoinSound(soundEnabled);
    setActiveBlockNote(`${block.value} — ${block.label}`);
    setHitBlocks((prev) => {
      if (prev.has(block.id)) return prev;
      const next = new Set(prev);
      next.add(block.id);
      return next;
    });
  };

  // Combine core projects + any additional public non-excluded GitHub repos into ONE uniform structure
  const allProjects = useMemo<UnifiedProject[]>(() => {
    const matchedRepoIds = new Set<number>();

    const coreCards = UNIFIED_PROJECTS.map((proj) => {
      const matched = liveRepos.find((r) => {
        const lower = r.name.toLowerCase();
        return proj.repoMatchKeys.some((k) => lower.includes(k.toLowerCase()));
      });
      if (!matched) return proj;
      matchedRepoIds.add(matched.id);
      const readmeText = readmeSummaries[matched.fullName.toLowerCase()];
      return {
        ...proj,
        repoUrl: matched.htmlUrl,
        liveUrl: proj.liveUrl || matched.homepage || undefined,
        stack: matched.language && proj.stack.startsWith('GitHub')
          ? `${matched.language} · GitHub`
          : proj.stack,
        summary: readmeText || matched.description || proj.summary,
      };
    });

    const extraRepos = liveRepos
      .filter((r) => !r.fork && !matchedRepoIds.has(r.id) && !isExcludedRepo(r.name))
      .filter((r) => r.name.toLowerCase() !== 'sarhank8')
      .slice(0, 9)
      .map((r, idx): UnifiedProject => {
        const theme = EXTRA_CARD_THEMES[idx % EXTRA_CARD_THEMES.length];
        const readmeText = readmeSummaries[r.fullName.toLowerCase()];
        return {
          id: `gh-${r.id}`,
          name: r.name,
          category: 'web-apps',
          categoryLabel: 'GitHub Repo',
          repoMatchKeys: [],
          stack: r.language ? `${r.language} · GitHub` : 'GitHub Repository',
          summary: readmeText || r.description || 'Public software project on github.com/sarhank8.',
          repoUrl: r.htmlUrl,
          liveUrl: r.homepage || undefined,
          pipeColor: theme.pipeColor,
          headerBg: theme.headerBg,
          headerSub: theme.headerSub,
          accentText: theme.accentText,
        };
      });

    return [...coreCards, ...extraRepos];
  }, [liveRepos, readmeSummaries]);

  const visibleProjects = useMemo(() => {
    if (projectFilter === 'all') return allProjects;
    return allProjects.filter((p) => p.category === projectFilter);
  }, [projectFilter, allProjects]);

  const allPRRecords = useMemo(() => {
    if (prSource === 'live' && livePRs.length > 0) {
      return livePRs.map((pr) => ({
        id: pr.id,
        repository: pr.repository,
        prLabel: `PR #${pr.number} · ${
          pr.status === 'merged' ? 'Merged' : pr.status === 'open' ? 'Open' : 'Closed'
        }`,
        status: pr.status,
        description: pr.title,
        meta: formatShortDate(pr.updatedAt || pr.createdAt),
        url: pr.url,
      }));
    }
    return OPEN_SOURCE_CONTRIBUTIONS.map((pr) => ({
      id: pr.id,
      repository: pr.repository,
      prLabel: pr.prLabel,
      status: pr.status as 'merged' | 'open' | 'closed',
      description: pr.description,
      meta: pr.domain,
      url: pr.repoUrl,
    }));
  }, [prSource, livePRs]);

  const prCounts = useMemo(
    () => ({
      all: allPRRecords.length,
      merged: allPRRecords.filter((p) => p.status === 'merged').length,
      open: allPRRecords.filter((p) => p.status === 'open').length,
      closed: allPRRecords.filter((p) => p.status === 'closed').length,
    }),
    [allPRRecords]
  );

  const visiblePRs = useMemo(() => {
    if (prFilter === 'all') return allPRRecords;
    return allPRRecords.filter((pr) => pr.status === prFilter);
  }, [prFilter, allPRRecords]);

  const copyContact = async (value: string, field: 'email' | 'phone') => {
    await navigator.clipboard.writeText(value);
    playCoinSound(soundEnabled);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#5C94FC] text-[#0F172A]">
      {/* Arcade Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b-2 border-[#020617]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateToPage('portfolio')}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus:outline-none cursor-pointer"
          >
            <span className="font-pixel text-[11px] sm:text-xs text-white tracking-wide">
              SARHAN
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#FBD000] tabular-nums">
              <CoinSprite className="w-3 h-3.5" />
              x{String(coinCount).padStart(2, '0')}
            </span>
          </button>

          <nav
            className="hidden md:flex items-center gap-5 text-xs font-semibold text-[#E2E8F0]"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => navigateToPage('portfolio')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'portfolio' ? 'text-[#FBD000]' : 'hover:text-[#FBD000]'
              }`}
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('projects')}
              className="hover:text-[#FBD000] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Projects
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('open-source')}
              className="hover:text-[#FBD000] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Source
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('play')}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'play' ? 'text-[#FBD000]' : 'hover:text-[#FBD000]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Play Mario
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('leaderboard')}
              className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'leaderboard' ? 'text-[#FBD000]' : 'hover:text-[#FBD000]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Leaderboard
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateToPage(page === 'play' ? 'leaderboard' : 'play')}
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-[#FBD000] text-[#0F172A] whitespace-nowrap shrink-0"
            >
              {page === 'play' ? <Trophy className="w-3.5 h-3.5" /> : <Gamepad2 className="w-3.5 h-3.5" />}
              {page === 'play' ? 'Ranks' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="p-2 rounded-md border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#FBD000]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#94A3B8]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setResumeOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#E52521] text-white border border-[#020617] hover:bg-[#C81E1E] transition-colors whitespace-nowrap shrink-0"
            >
              View Resume
            </button>
          </div>
        </div>
      </header>

      {/* DEDICATED PAGE: PLAY MARIO */}
      {page === 'play' && (
        <main className="world-overworld-sky min-h-[calc(100dvh-4rem)] py-4 sm:py-10 relative overflow-hidden">
          <div className="pointer-events-none absolute top-10 left-[4%] opacity-90 cloud-drift-slow hidden md:block">
            <CloudSprite className="w-24 h-12" />
          </div>
          <div className="pointer-events-none absolute top-16 right-[5%] opacity-90 cloud-drift-fast hidden md:block">
            <CloudSprite className="w-28 h-14" />
          </div>

          <div className="relative max-w-5xl mx-auto px-3 sm:px-6 space-y-3 sm:space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1 sm:space-y-2 min-w-0">
                <button
                  type="button"
                  onClick={() => navigateToPage('portfolio')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FEF3C7] hover:text-white transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Portfolio
                </button>
                <div className="font-pixel text-[9px] sm:text-[10px] text-[#FBD000] drop-shadow-[0_2px_0_#0F172A] hidden sm:block">
                  ARCADE MODE · ENDLESS RUNNER
                </div>
                <h1 className="font-display text-2xl sm:text-4xl font-bold text-white drop-shadow-[0_3px_0_#0F172A] leading-tight">
                  Play Super Mario Runner
                </h1>
              </div>

              <button
                type="button"
                onClick={() => navigateToPage('leaderboard')}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs font-bold rounded-lg bg-[#FBD000] text-[#0F172A] border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A] hover:bg-[#F59E0B] transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                View Leaderboard
              </button>
            </div>

            <div className="rounded-2xl bg-white p-3 sm:p-6 arcade-card">
              <EndlessMarioGame
                soundEnabled={soundEnabled}
                onActivePlayChange={setGamePlaying}
                onLeaderboardChange={setLeaderboard}
                onOpenLeaderboard={() => navigateToPage('leaderboard')}
              />
            </div>
          </div>
        </main>
      )}

      {/* DEDICATED PAGE: LEADERBOARD */}
      {page === 'leaderboard' && (
        <main>
          <LeaderboardPage
            entries={leaderboard}
            onEntriesChange={setLeaderboard}
            onPlayMario={() => navigateToPage('play')}
          />
        </main>
      )}

      {/* MAIN PORTFOLIO PAGE */}
      {page === 'portfolio' && (
        <>
          <main id="top">
            {/* WORLD 1-1: Overworld Sky Hero */}
            <section className="world-overworld-sky relative overflow-hidden pt-10 pb-20 md:pt-14 md:pb-24 border-b-4 border-[#0F172A]">
              <div className="pointer-events-none absolute top-8 left-[6%] opacity-95 cloud-drift-slow hidden sm:block">
                <CloudSprite className="w-24 h-12" />
              </div>
              <div className="pointer-events-none absolute top-14 right-[8%] opacity-95 cloud-drift-fast hidden md:block">
                <CloudSprite className="w-28 h-14" />
              </div>
              <div className="pointer-events-none absolute top-44 left-[42%] opacity-80 cloud-drift-slow hidden lg:block">
                <CloudSprite className="w-20 h-10" />
              </div>

              <svg
                viewBox="0 0 1440 120"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-16 sm:h-24"
                aria-hidden="true"
              >
                <path d="M-40,120 Q120,0 280,120 Z" fill="#2E8B57" stroke="#0F172A" strokeWidth="4" />
                <path d="M180,120 Q340,38 500,120 Z" fill="#43B047" stroke="#0F172A" strokeWidth="4" />
                <path d="M780,120 Q960,-10 1140,120 Z" fill="#2E8B57" stroke="#0F172A" strokeWidth="4" />
                <path d="M1080,120 Q1260,30 1440,120 Z" fill="#43B047" stroke="#0F172A" strokeWidth="4" />
              </svg>

              <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  <div className="lg:col-span-8 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="font-pixel text-[10px] sm:text-xs text-[#FBD000] drop-shadow-[0_2px_0_#0F172A]">
                        WORLD 1-1 · AHMEDABAD, INDIA
                      </div>
                      <h1 className="font-display text-[clamp(2.5rem,5vw,4.15rem)] font-bold leading-[1.03] tracking-[-0.025em] text-white drop-shadow-[0_4px_0_#0F172A] text-balance">
                        {PROFILE.name}
                      </h1>
                      <div className="rounded-xl bg-white/95 p-5 sm:p-6 arcade-card max-w-2xl space-y-4">
                        <div className="text-xs font-semibold text-[#1D4ED8]">
                          {PROFILE.role} · Applied AI/ML &amp; Full-Stack Systems
                        </div>
                        <p className="text-sm sm:text-base leading-relaxed text-[#1E293B]">
                          {PROFILE.summary}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-1">
                          <button
                            type="button"
                            onClick={() => navigateToPage('play')}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#E52521] text-white border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A] hover:-translate-y-0.5 transition-transform whitespace-nowrap shrink-0"
                          >
                            <Gamepad2 className="w-4 h-4 text-[#FBD000]" />
                            Play Mario
                          </button>
                          <a
                            href="#projects"
                            onClick={() => playPipeSound(soundEnabled)}
                            className="px-4 py-2.5 text-xs font-bold rounded-lg bg-[#1D4ED8] text-white border-2 border-[#0F172A] shadow-[0_3px_0_#0F172A] hover:-translate-y-0.5 transition-transform whitespace-nowrap shrink-0"
                          >
                            View Projects
                          </a>
                          <a
                            href={PROFILE.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                          >
                            GitHub
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={PROFILE.linkedinUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] hover:text-[#047857] transition-colors whitespace-nowrap shrink-0"
                          >
                            LinkedIn
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={RESUME_URL}
                            download="Sarhankhan_Pathan_CV.pdf"
                            className="text-xs font-bold text-[#475569] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
                          >
                            Download CV
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Interactive ? Blocks (Languages & Frameworks) */}
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        {LANGUAGE_BLOCKS.map((blk) => (
                          <div key={blk.id} className="flex items-center gap-2">
                            <QuestionBlockButton
                              hit={hitBlocks.has(blk.id)}
                              label={`Reveal ${blk.value} & frameworks (+100 coin)`}
                              onClick={() => handleHitHeroBlock(blk)}
                            />
                            {hitBlocks.has(blk.id) && (
                              <div className="rounded-md bg-white px-2.5 py-1 border-2 border-[#0F172A] text-xs font-bold shadow-[2px_2px_0_#0F172A]">
                                <span className={blk.text}>{blk.value}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="inline-block rounded-lg bg-[#0F172A]/85 px-3 py-1.5 text-xs font-medium text-[#FEF3C7]">
                        {activeBlockNote}
                      </div>
                    </div>
                  </div>

                  {/* Right: Player 1 Pixelated Mario Portrait */}
                  <div className="lg:col-span-4 flex flex-col">
                    <div className="relative flex-1 min-h-[320px] lg:h-full rounded-2xl bg-[#5C94FC] overflow-hidden arcade-card">
                      <img
                        src={portraitMode === 'pixel' ? PIXEL_PORTRAIT_URL : ORIGINAL_PORTRAIT_URL}
                        alt={
                          portraitMode === 'pixel'
                            ? `${PROFILE.name} pixelated Mario-style portrait`
                            : PROFILE.name
                        }
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top block"
                        style={
                          portraitMode === 'pixel'
                            ? { imageRendering: 'pixelated' }
                            : undefined
                        }
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 flex items-end justify-between gap-2">
                        <span className="font-pixel text-[10px] text-[#FBD000]">
                          PLAYER 1
                        </span>
                        <div className="flex items-center gap-1 p-0.5 rounded-md bg-black/50 border border-white/25">
                          <button
                            type="button"
                            onClick={() => setPortraitMode('pixel')}
                            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors whitespace-nowrap ${
                              portraitMode === 'pixel'
                                ? 'bg-[#FBD000] text-[#0F172A]'
                                : 'text-white/85 hover:text-white'
                            }`}
                          >
                            Pixel
                          </button>
                          <button
                            type="button"
                            onClick={() => setPortraitMode('photo')}
                            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors whitespace-nowrap ${
                              portraitMode === 'photo'
                                ? 'bg-white text-[#0F172A]'
                                : 'text-white/85 hover:text-white'
                            }`}
                          >
                            Photo
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Language & Framework Solid Arcade Cards */}
                <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {LANGUAGE_BLOCKS.map((blk) => (
                    <div
                      key={blk.id}
                      className={`rounded-xl p-4 arcade-card ${blk.bg} flex flex-col justify-between gap-1.5`}
                    >
                      <div className="font-display text-2xl sm:text-3xl font-bold">
                        {blk.value}
                      </div>
                      <div className="text-xs font-medium opacity-95 leading-snug">
                        {blk.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* WORLD 1-2: Uniform Project Pipes Grid (no Interactive Lab) */}
            <section id="projects" className="world-meadow-grid py-16 border-b-4 border-[#0F172A] scroll-mt-16">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="space-y-2 max-w-xl">
                    <div className="font-pixel text-[10px] text-[#047857]">
                      WORLD 1-2 · PROJECT PIPES
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
                      Projects
                    </h2>
                    <p className="text-sm text-[#334155] leading-relaxed">
                      Every project shares a clean card with a short summary pulled from its README, language stack, and direct GitHub or live links.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 p-1 bg-white border-2 border-[#0F172A] rounded-lg w-fit shadow-[3px_3px_0_#0F172A]">
                    {(
                      [
                        { id: 'all', label: `All (${allProjects.length})` },
                        { id: 'ai-ml', label: 'AI / ML' },
                        { id: 'full-stack', label: 'Full-Stack' },
                        { id: 'web-apps', label: 'Web Apps' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setProjectFilter(cat.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 ${
                          projectFilter === cat.id
                            ? 'bg-[#0F172A] text-[#FBD000]'
                            : 'text-[#334155] hover:text-[#0F172A]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {visibleProjects.map((project, idx) => (
                    <article
                      key={project.id}
                      className="rounded-2xl bg-white overflow-hidden flex flex-col justify-between arcade-card arcade-card-hover h-full"
                    >
                      <div
                        className={`px-5 py-4 border-b-2 border-[#0F172A] flex items-center justify-between gap-3 ${project.headerBg}`}
                      >
                        <div className="min-w-0">
                          <div className={`text-[11px] font-semibold ${project.headerSub}`}>
                            {String(idx + 1).padStart(2, '0')}. {project.categoryLabel}
                          </div>
                          <h3 className="font-display text-xl font-bold text-white truncate mt-0.5">
                            {project.name}
                          </h3>
                        </div>
                        <WarpPipeSprite color={project.pipeColor} className="w-8 h-9 shrink-0" />
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <p className="text-sm leading-relaxed text-[#334155]">
                            {project.summary}
                          </p>
                          <div className="text-xs font-medium text-[#64748B]">
                            {project.stack}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E8F0] text-xs">
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#0F172A] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                          >
                            GitHub
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 font-bold hover:underline transition-colors whitespace-nowrap shrink-0 ${project.accentText}`}
                            >
                              <Globe className="w-3.5 h-3.5 shrink-0" />
                              {project.liveNote ? `Live (${project.liveNote})` : 'Live Site'}
                              <ArrowUpRight className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* WORLD 1-3: Open Source Starway — All GitHub PRs */}
            <section id="open-source" className="world-starway-sky py-16 border-b-4 border-[#0F172A] scroll-mt-16">
              <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
                  <div className="space-y-2 max-w-xl">
                    <div className="font-pixel text-[10px] text-[#0E7490]">
                      WORLD 1-3 · ALL GITHUB PRs TILL DATE
                    </div>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
                      Open Source Contributions
                    </h2>
                    <p className="text-sm text-[#334155] leading-relaxed">
                      {prSource === 'live'
                        ? `Synced live from GitHub API (${allPRRecords.length} pull requests authored by sarhank8).`
                        : 'Pull requests from your resume (automatically syncs all live GitHub PRs when API access is available).'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-white border-2 border-[#0F172A] rounded-lg w-fit shadow-[3px_3px_0_#0F172A]">
                      {(
                        [
                          { id: 'all', label: `All (${prCounts.all})` },
                          { id: 'merged', label: `Merged (${prCounts.merged})` },
                          { id: 'open', label: `Open (${prCounts.open})` },
                          ...(prCounts.closed > 0
                            ? [{ id: 'closed' as const, label: `Closed (${prCounts.closed})` }]
                            : []),
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setPrFilter(tab.id)}
                          className={`px-3 py-1.5 text-xs font-bold rounded transition-colors whitespace-nowrap shrink-0 ${
                            prFilter === tab.id
                              ? 'bg-[#047857] text-white'
                              : 'text-[#334155] hover:text-[#0F172A]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => syncGitHub(true)}
                      disabled={syncing}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-white border-2 border-[#0F172A] shadow-[3px_3px_0_#0F172A] text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                      Sync GitHub
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-white overflow-hidden divide-y divide-[#E2E8F0] arcade-card">
                  {visiblePRs.length === 0 ? (
                    <div className="px-6 py-10 text-center text-sm text-[#64748B]">
                      No pull requests in this category.
                    </div>
                  ) : (
                    visiblePRs.map((pr) => (
                      <div
                        key={pr.id}
                        className="px-6 py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline hover:bg-[#F0FDF4] transition-colors"
                      >
                        <div className="md:col-span-4 space-y-0.5 min-w-0">
                          <a
                            href={pr.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-sm font-bold text-[#0F172A] hover:text-[#047857] transition-colors inline-flex items-center gap-1 break-all"
                          >
                            {pr.repository}
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                          </a>
                          <div className="text-xs text-[#64748B]">{pr.meta}</div>
                        </div>

                        <div className="md:col-span-5 text-sm leading-relaxed text-[#334155]">
                          {pr.description}
                        </div>

                        <div className="md:col-span-3 md:text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${
                              pr.status === 'merged'
                                ? 'text-[#047857]'
                                : pr.status === 'open'
                                  ? 'text-[#B45309]'
                                  : 'text-[#64748B]'
                            }`}
                          >
                            {pr.status === 'merged' ? (
                              <GitMerge className="w-3.5 h-3.5 shrink-0" />
                            ) : pr.status === 'open' ? (
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                            )}
                            {pr.prLabel}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* WORLD 1-4: Sunset Courtyard (Skills & Education) */}
            <section id="skills" className="world-sunset-courtyard py-16 border-b-4 border-[#0F172A] scroll-mt-16">
              <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  <div className="lg:col-span-8 space-y-6">
                    <div className="space-y-2">
                      <div className="font-pixel text-[10px] text-[#B45309]">
                        WORLD 1-4 · POWER-UPS
                      </div>
                      <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
                        Technical Skills
                      </h2>
                    </div>

                    <div className="rounded-2xl bg-white overflow-hidden divide-y-2 divide-[#0F172A] arcade-card">
                      {SKILL_GROUPS.map((group, idx) => {
                        const colors = [
                          'bg-[#1D4ED8] text-white',
                          'bg-[#047857] text-white',
                          'bg-[#0E7490] text-white',
                          'bg-[#BE123C] text-white',
                        ];
                        return (
                          <div
                            key={group.label}
                            className="grid grid-cols-1 sm:grid-cols-12 items-stretch"
                          >
                            <div
                              className={`sm:col-span-3 px-5 py-4 flex items-center text-xs font-bold ${
                                colors[idx % colors.length]
                              }`}
                            >
                              {group.label}
                            </div>
                            <div className="sm:col-span-9 px-5 py-4 flex items-center text-sm leading-relaxed text-[#1E293B]">
                              {group.items.join(' · ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-4 space-y-6">
                    <div className="space-y-2">
                      <div className="font-pixel text-[10px] text-[#BE123C]">GOLD BLOCK</div>
                      <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
                        Education
                      </h2>
                    </div>
                    <div className="rounded-2xl bg-[#FBD000] text-[#0F172A] p-6 space-y-4 arcade-card">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#78350F] tabular-nums">
                          {EDUCATION.period} · {EDUCATION.location}
                        </div>
                        <h3 className="font-display text-xl font-bold text-[#0F172A]">
                          {EDUCATION.institution}
                        </h3>
                        <div className="text-sm font-semibold text-[#1E293B]">
                          {EDUCATION.degree}
                        </div>
                      </div>

                      <div className="pt-3 border-t-2 border-[#0F172A]/20 flex items-baseline justify-between">
                        <span className="text-xs font-bold text-[#78350F]">CPI</span>
                        <span className="font-display tabular-nums text-2xl font-bold text-[#0F172A]">
                          {EDUCATION.cpi}
                        </span>
                      </div>

                      <div className="pt-3 border-t-2 border-[#0F172A]/20 space-y-1">
                        <div className="text-xs font-bold text-[#0F172A]">Relevant Coursework</div>
                        <div className="text-xs font-semibold leading-relaxed text-[#78350F]">
                          {EDUCATION.coursework.join(' · ')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>

          {/* COURSE CLEAR: Castle Finish Footer */}
          <footer id="contact" className="bg-[#1E1B4B] text-white pt-14 pb-32 sm:pb-36 scroll-mt-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4 max-w-xl">
                  <FlagpoleSprite className="w-10 h-20 shrink-0 hidden sm:block" />
                  <div className="space-y-2">
                    <div className="font-pixel text-[10px] text-[#FBD000]">
                      {reachedFinish ? 'COURSE CLEAR · +500 BONUS' : 'GOAL FLAGPOLE'}
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      Thanks for scrolling — let&apos;s build together.
                    </h2>
                    <p className="text-sm text-[#C7D2FE]">
                      Open to software engineering and applied AI/ML internships, open-source collaboration, and project chats.
                    </p>
                    <div className="font-pixel text-[10px] text-[#6EE7B7] tabular-nums pt-1">
                      SCORE {String(score).padStart(6, '0')} · COINS x{String(coinCount).padStart(2, '0')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={OPEN_GMAIL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#FBD000] text-[#0F172A] border-2 border-[#020617] shadow-[0_3px_0_#020617] hover:bg-[#F59E0B] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Open Gmail
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => copyContact(PROFILE.email, 'email')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg border-2 border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedField === 'email' ? (
                      <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedField === 'email' ? 'Copied email' : PROFILE.email}
                  </button>
                  <button
                    onClick={() => copyContact(PROFILE.phone, 'phone')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg border-2 border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors tabular-nums whitespace-nowrap shrink-0"
                  >
                    {copiedField === 'phone' ? (
                      <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedField === 'phone' ? 'Copied number' : PROFILE.phone}
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#C7D2FE]">
                <div>
                  © 2026 {PROFILE.name} · {PROFILE.location}
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => navigateToPage('play')}
                    className="hover:text-[#FBD000] transition-colors"
                  >
                    Play Mario
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPage('leaderboard')}
                    className="hover:text-[#FBD000] transition-colors"
                  >
                    Leaderboard
                  </button>
                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FBD000] transition-colors"
                  >
                    {PROFILE.githubHandle}
                  </a>
                  <a
                    href={PROFILE.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#FBD000] transition-colors"
                  >
                    {PROFILE.linkedinHandle}
                  </a>
                </div>
              </div>
            </div>
          </footer>

          <ScrollWorldTrack
            soundEnabled={soundEnabled}
            gamePlaying={gamePlaying}
            onCoinCollected={handleCoinCollected}
            collectedCoins={collectedCoins}
            onReachFinish={handleReachFinish}
          />
        </>
      )}

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
    </div>
  );
}
