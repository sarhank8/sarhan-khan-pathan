export interface LiveGitHubPR {
  id: string;
  repository: string;
  number: number;
  title: string;
  status: 'merged' | 'open' | 'closed';
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiveGitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  stars: number;
  forks: number;
  updatedAt: string;
  fork: boolean;
}

const GITHUB_USER = 'sarhank8';
const CACHE_PR_KEY = 'sarhank8_gh_prs_cache_v2';
const CACHE_REPO_KEY = 'sarhank8_gh_repos_cache_v2';
const CACHE_README_PREFIX = 'sarhank8_readme_v1_';
const CACHE_TTL_MS = 1000 * 60 * 15;

// Excluded repositories requested by the user
const EXCLUDED_REPO_PATTERNS = [
  /^ats$/i,
  /\bats[-_]/i,
  /[-_]ats\b/i,
  /odoo/i,
  /aab[-_\s]?e[-_\s]?hayat/i,
  /aabehayat/i,
];

export function isExcludedRepo(name: string): boolean {
  const clean = name.trim();
  return EXCLUDED_REPO_PATTERNS.some((pattern) => pattern.test(clean));
}

interface CachedPayload<T> {
  timestamp: number;
  data: T;
}

function readCache<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPayload<T>;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T): void {
  try {
    const payload: CachedPayload<T> = { timestamp: Date.now(), data };
    sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export async function fetchAllGitHubPRs(forceRefresh = false): Promise<{
  prs: LiveGitHubPR[];
  source: 'live' | 'error';
}> {
  if (!forceRefresh) {
    const cached = readCache<LiveGitHubPR[]>(CACHE_PR_KEY);
    if (cached && cached.length > 0) {
      return { prs: cached, source: 'live' };
    }
  }

  try {
    const res = await fetch(
      `https://api.github.com/search/issues?q=type:pr+author:${encodeURIComponent(GITHUB_USER)}&per_page=100&sort=updated&order=desc`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) throw new Error(`GitHub PR API ${res.status}`);
    const json = await res.json();
    const items = Array.isArray(json?.items) ? json.items : [];

    const prs: LiveGitHubPR[] = items.map((item: {
      id: number;
      number: number;
      title: string;
      state: string;
      html_url: string;
      repository_url?: string;
      created_at: string;
      updated_at: string;
      pull_request?: { merged_at?: string | null };
    }) => {
      const repoMatch = (item.repository_url || '').match(/repos\/([^/]+\/[^/]+)$/);
      const repository = repoMatch ? repoMatch[1] : 'github';
      const isMerged = Boolean(item.pull_request?.merged_at);
      const status: LiveGitHubPR['status'] = isMerged
        ? 'merged'
        : item.state === 'open'
          ? 'open'
          : 'closed';

      return {
        id: `gh-pr-${item.id}`,
        repository,
        number: item.number,
        title: item.title,
        status,
        url: item.html_url,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      };
    });

    writeCache(CACHE_PR_KEY, prs);
    return { prs, source: 'live' };
  } catch {
    return { prs: [], source: 'error' };
  }
}

export async function fetchAllGitHubRepos(forceRefresh = false): Promise<{
  repos: LiveGitHubRepo[];
  source: 'live' | 'error';
}> {
  if (!forceRefresh) {
    const cached = readCache<LiveGitHubRepo[]>(CACHE_REPO_KEY);
    if (cached && cached.length > 0) {
      return { repos: cached, source: 'live' };
    }
  }

  try {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(GITHUB_USER)}/repos?per_page=100&sort=updated&type=owner`,
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) throw new Error(`GitHub Repo API ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Invalid repo list');

    const repos: LiveGitHubRepo[] = items
      .filter((r: { name: string }) => !isExcludedRepo(r.name))
      .map((r: {
        id: number;
        name: string;
        full_name: string;
        description: string | null;
        html_url: string;
        homepage: string | null;
        language: string | null;
        stargazers_count: number;
        forks_count: number;
        updated_at: string;
        fork: boolean;
      }) => ({
        id: r.id,
        name: r.name,
        fullName: r.full_name,
        description: r.description,
        htmlUrl: r.html_url,
        homepage: r.homepage && r.homepage.trim() ? r.homepage.trim() : null,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        updatedAt: r.updated_at,
        fork: r.fork,
      }));

    writeCache(CACHE_REPO_KEY, repos);
    return { repos, source: 'live' };
  } catch {
    return { repos: [], source: 'error' };
  }
}

/**
 * Extracts a crisp, badge-free 1–2 sentence summary from raw README markdown.
 */
function extractReadmeSummary(markdown: string): string | null {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, '');
  const lines = withoutCode.split(/\r?\n/);
  const paragraphs: string[] = [];
  let buf: string[] = [];

  const flush = () => {
    const joined = buf.join(' ').trim();
    if (joined) paragraphs.push(joined);
    buf = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }
    if (
      line.startsWith('#') ||
      line.startsWith('![') ||
      line.startsWith('[![') ||
      line.startsWith('<') ||
      line.startsWith('---') ||
      line.startsWith('===') ||
      line.startsWith('>') ||
      line.startsWith('- ') ||
      line.startsWith('* ') ||
      /^\d+\.\s/.test(line)
    ) {
      flush();
      continue;
    }
    buf.push(line);
  }
  flush();

  for (const p of paragraphs) {
    const cleaned = p
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length >= 28 && !/^https?:\/\//i.test(cleaned)) {
      if (cleaned.length <= 165) return cleaned;
      const cut = cleaned.slice(0, 162);
      const lastSpace = cut.lastIndexOf(' ');
      return `${cut.slice(0, lastSpace > 90 ? lastSpace : 162).replace(/[.,;:]+$/, '')}…`;
    }
  }
  return null;
}

export async function fetchRepoReadmeSummary(fullName: string): Promise<string | null> {
  const key = `${CACHE_README_PREFIX}${fullName.toLowerCase()}`;
  const cached = readCache<string>(key);
  if (cached) return cached;

  try {
    const res = await fetch(`https://api.github.com/repos/${fullName}/readme`, {
      headers: { Accept: 'application/vnd.github.raw' },
    });
    if (!res.ok) return null;
    const text = await res.text();
    const summary = extractReadmeSummary(text);
    if (summary) writeCache(key, summary);
    return summary;
  } catch {
    return null;
  }
}
