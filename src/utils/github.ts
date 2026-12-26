import type {
  ConstellationEdge,
  ConstellationNode,
  ExternalRepoEntry,
  ProjectCategory,
  ProjectItem,
  RawGitHubRepo,
  SiteConfig,
} from '../types/portfolio';
import { isPlaceholderValue, sanitizeExternalUrl } from './sharing';

export interface ProjectFilters {
  query: string;
  category: ProjectCategory | 'all';
  language: string;
  topic: string;
  sortBy: 'featured' | 'updated' | 'stars' | 'name';
}

export function isConfiguredUsername(username: string): boolean {
  const trimmed = username.trim();
  if (!trimmed || isPlaceholderValue(trimmed)) return false;
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(trimmed);
}

export function classifyRepo(
  repo: Pick<RawGitHubRepo, 'name' | 'description' | 'topics'> & { full_name?: string },
  config: Pick<SiteConfig, 'categoryOverrides' | 'categoryKeywords'>,
): ProjectCategory {
  const fullKey = repo.full_name?.toLowerCase();
  const nameKey = repo.name.toLowerCase();
  const override =
    (fullKey ? config.categoryOverrides[fullKey] : undefined) ??
    config.categoryOverrides[nameKey] ??
    config.categoryOverrides[repo.name];
  if (override) {
    return override;
  }

  const topics = (repo.topics ?? []).map((t) => t.toLowerCase());
  const haystack = `${repo.name} ${repo.description ?? ''} ${topics.join(' ')}`.toLowerCase();

  const matchesAny = (keywords: string[]) =>
    keywords.some((kw) => {
      const normalized = kw.toLowerCase();
      if (topics.includes(normalized)) return true;
      const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack);
    });

  if (matchesAny(config.categoryKeywords.games)) return 'games';
  if (matchesAny(config.categoryKeywords.documents)) return 'documents';
  if (matchesAny(config.categoryKeywords.tools)) return 'tools';
  return 'projects';
}

export function resolveDemoUrl(repo: RawGitHubRepo): {
  url: string | null;
  source: 'homepage' | 'pages' | null;
} {
  const safeHomepage = sanitizeExternalUrl(repo.homepage);
  if (safeHomepage) {
    return { url: safeHomepage, source: 'homepage' };
  }

  if (repo.has_pages) {
    const owner = repo.full_name.split('/')[0];
    if (owner) {
      const isUserSite = repo.name.toLowerCase() === `${owner.toLowerCase()}.github.io`;
      const pagesUrl = isUserSite
        ? `https://${owner}.github.io/`
        : `https://${owner}.github.io/${repo.name}/`;
      const safePages = sanitizeExternalUrl(pagesUrl);
      if (safePages) {
        return { url: safePages, source: 'pages' };
      }
    }
  }

  return { url: null, source: null };
}

export function normalizeRepos(
  rawRepos: RawGitHubRepo[],
  config: Pick<
    SiteConfig,
    'featuredRepo' | 'categoryOverrides' | 'categoryKeywords' | 'hiddenRepos'
  >,
): ProjectItem[] {
  const hiddenSet = new Set(config.hiddenRepos.map((name) => name.toLowerCase()));

  const visible = rawRepos.filter(
    (repo) => !repo.private && !repo.disabled && !hiddenSet.has(repo.name.toLowerCase()),
  );

  const items: ProjectItem[] = visible.map((repo) => {
    const category = classifyRepo(repo, config);
    const demo = resolveDemoUrl(repo);
    const safeRepoUrl =
      sanitizeExternalUrl(repo.html_url) ?? `https://github.com/${repo.full_name}`;

    return {
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: (repo.description ?? '').trim() || 'No description provided in this repository.',
      repoUrl: safeRepoUrl,
      demoUrl: demo.url,
      demoSource: demo.source,
      language: repo.language ?? null,
      topics: (repo.topics ?? []).map((t) => t.trim()).filter(Boolean),
      category,
      stars: Number.isFinite(repo.stargazers_count) ? repo.stargazers_count : 0,
      forks: Number.isFinite(repo.forks_count) ? repo.forks_count : 0,
      isFork: Boolean(repo.fork),
      isArchived: Boolean(repo.archived),
      isFeatured: false,
      defaultBranch: repo.default_branch || 'main',
      updatedAt: repo.updated_at,
      pushedAt: repo.pushed_at || repo.updated_at,
      licenseName: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
        ? repo.license.spdx_id
        : null,
    };
  });

  // Assign single featured repository: explicit config match -> top playable game -> most starred non-archived
  const explicitName = config.featuredRepo.trim().toLowerCase();
  let featured = explicitName
    ? items.find((item) => item.name.toLowerCase() === explicitName)
    : undefined;

  if (!featured && items.length > 0) {
    const nonArchived = items.filter((item) => !item.isArchived);
    const pool = nonArchived.length > 0 ? nonArchived : items;
    const gamePool = pool.filter((item) => item.category === 'games');
    const candidates = gamePool.length > 0 ? gamePool : pool;

    featured = [...candidates].sort((a, b) => {
      const demoScoreA = a.demoUrl ? 1 : 0;
      const demoScoreB = b.demoUrl ? 1 : 0;
      if (demoScoreB !== demoScoreA) return demoScoreB - demoScoreA;
      if (b.stars !== a.stars) return b.stars - a.stars;
      return new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
    })[0];
  }

  if (featured) {
    featured.isFeatured = true;
  }

  return items;
}

export function extractFilterFacets(projects: ProjectItem[]): {
  languages: string[];
  topics: string[];
  counts: Record<ProjectCategory | 'all', number>;
} {
  const langCounts = new Map<string, number>();
  const topicCounts = new Map<string, number>();
  const counts: Record<ProjectCategory | 'all', number> = {
    all: projects.length,
    games: 0,
    projects: 0,
    tools: 0,
    documents: 0,
  };

  for (const project of projects) {
    counts[project.category] += 1;
    if (project.language) {
      langCounts.set(project.language, (langCounts.get(project.language) ?? 0) + 1);
    }
    for (const topic of project.topics) {
      topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1);
    }
  }

  const languages = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([lang]) => lang);

  const topics = [...topicCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 18)
    .map(([topic]) => topic);

  return { languages, topics, counts };
}

export function filterAndSortProjects(
  projects: ProjectItem[],
  filters: ProjectFilters,
): ProjectItem[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = projects.filter((project) => {
    if (filters.category !== 'all' && project.category !== filters.category) {
      return false;
    }
    if (filters.language !== 'all' && project.language !== filters.language) {
      return false;
    }
    if (filters.topic !== 'all' && !project.topics.includes(filters.topic)) {
      return false;
    }
    if (q) {
      const hay = `${project.name} ${project.description} ${project.language ?? ''} ${project.topics.join(' ')} ${project.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'stars':
        return b.stars - a.stars || new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
      case 'updated':
        return new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
      case 'featured':
      default: {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        const catRank = (cat: ProjectCategory) =>
          cat === 'games' ? 0 : cat === 'projects' ? 1 : cat === 'tools' ? 2 : 3;
        const rankDiff = catRank(a.category) - catRank(b.category);
        if (rankDiff !== 0) return rankDiff;
        if (b.stars !== a.stars) return b.stars - a.stars;
        return new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
      }
    }
  });
}

function deterministicHash(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Computes deterministic elliptical orbital coordinates for the interactive
 * project constellation. Games occupy the warm inner orbit for visual priority.
 */
export function computeConstellationLayout(
  projects: ProjectItem[],
  width: number,
  height: number,
): { nodes: ConstellationNode[]; edges: ConstellationEdge[] } {
  if (projects.length === 0) {
    return { nodes: [], edges: [] };
  }

  const cx = width / 2;
  const cy = height / 2;
  const maxRx = Math.max(120, width * 0.42);
  const maxRy = Math.max(90, height * 0.39);

  const ringForCategory: Record<ProjectCategory, number> = {
    games: 1,
    projects: 2,
    tools: 3,
    documents: 3,
  };

  const grouped: Record<number, ProjectItem[]> = { 1: [], 2: [], 3: [] };
  const sorted = [...projects].sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return a.name.localeCompare(b.name);
  });

  // Cap orbital map to 18 balanced nodes so labels and rings remain clean and spacious.
  const featured = sorted.find((p) => p.isFeatured);
  const remaining = sorted.filter((p) => !p.isFeatured);
  const maxOther = 17;
  const pickByRing = (ring: number, limit: number) =>
    remaining.filter((p) => ringForCategory[p.category] === ring).slice(0, limit);

  grouped[1] = pickByRing(1, 6);
  grouped[3] = pickByRing(3, 5);
  const used = grouped[1].length + grouped[3].length;
  grouped[2] = pickByRing(2, Math.max(0, maxOther - used));

  // If fewer outer/inner items exist, allow middle ring to fill remaining slots up to 18 total.
  const totalPicked = grouped[1].length + grouped[2].length + grouped[3].length;
  if (totalPicked < maxOther) {
    const pickedIds = new Set([...grouped[1], ...grouped[2], ...grouped[3]].map((p) => p.id));
    for (const candidate of remaining) {
      if (grouped[1].length + grouped[2].length + grouped[3].length >= maxOther) break;
      if (pickedIds.has(candidate.id)) continue;
      grouped[ringForCategory[candidate.category]].push(candidate);
      pickedIds.add(candidate.id);
    }
  }

  const nodes: ConstellationNode[] = [];
  if (featured) {
    nodes.push({
      project: featured,
      x: cx,
      y: cy,
      radius: 22,
      orbitRing: 0,
      angle: 0,
    });
  }

  const ringRatios = [0, 0.39, 0.69, 0.96];
  const ringPhase = [0, -0.5, 0.18, 0.65];

  for (const ring of [1, 2, 3] as const) {
    const bucket = grouped[ring];
    const count = bucket.length;
    if (count === 0) continue;

    bucket.forEach((project, idx) => {
      const baseAngle = ringPhase[ring] + (idx / count) * Math.PI * 2;
      const jitter = ((deterministicHash(project.fullName) % 100) / 100 - 0.5) * 0.16;
      const angle = baseAngle + jitter;
      const ratioJitter = ((deterministicHash(project.name) % 100) / 100 - 0.5) * 0.08;
      const rx = maxRx * Math.min(1.02, Math.max(0.28, ringRatios[ring] + ratioJitter));
      const ry = maxRy * Math.min(1.02, Math.max(0.28, ringRatios[ring] + ratioJitter));
      const starBoost = Math.min(7, Math.log10(project.stars + 1) * 3);
      const baseRadius = project.category === 'games' ? 13 : project.category === 'projects' ? 10 : 8.5;

      nodes.push({
        project,
        x: Math.round((cx + Math.cos(angle) * rx) * 10) / 10,
        y: Math.round((cy + Math.sin(angle) * ry) * 10) / 10,
        radius: Math.round((baseRadius + starBoost) * 10) / 10,
        orbitRing: ring,
        angle,
      });
    });
  }

  // Build subtle edges connecting nodes sharing a primary language or topic
  const edges: ConstellationEdge[] = [];
  const edgeKeys = new Set<string>();

  for (let i = 0; i < nodes.length; i += 1) {
    let linksForNode = 0;
    for (let j = i + 1; j < nodes.length; j += 1) {
      if (linksForNode >= 2) break;
      const a = nodes[i].project;
      const b = nodes[j].project;

      const sharedTopic = a.topics.find((t) => b.topics.includes(t));
      const sharedLang = a.language && b.language && a.language === b.language ? a.language : null;
      const label = sharedTopic ?? sharedLang;
      if (!label) continue;

      const key = `${a.id}-${b.id}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);

      edges.push({
        fromId: a.id,
        toId: b.id,
        strength: sharedTopic ? 2 : 1,
        sharedLabel: label,
      });
      linksForNode += 1;
    }
  }

  return { nodes, edges };
}

export interface GitHubFetchError {
  kind: 'rate-limit' | 'not-found' | 'network' | 'http';
  message: string;
  resetAt?: string;
  status?: number;
}

export interface GitHubFetchResult {
  profile: {
    login: string;
    name: string | null;
    bio: string | null;
    avatarUrl: string | null;
    htmlUrl: string;
    publicRepos: number;
    followers: number;
  } | null;
  repos: RawGitHubRepo[];
  rateRemaining: number | null;
  error?: GitHubFetchError;
}

export async function fetchPublicGitHubPortfolio(
  username: string,
  signal?: AbortSignal,
): Promise<GitHubFetchResult> {
  const cleanUser = encodeURIComponent(username.trim());
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  };

  try {
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${cleanUser}`, { headers, signal }),
      fetch(`https://api.github.com/users/${cleanUser}/repos?per_page=100&sort=updated&type=owner`, {
        headers,
        signal,
      }),
    ]);

    const rateHeader = reposRes.headers.get('x-ratelimit-remaining');
    const rateRemaining = rateHeader !== null ? Number(rateHeader) : null;
    const resetHeader = reposRes.headers.get('x-ratelimit-reset');
    const resetAt =
      resetHeader && Number(resetHeader) > 0
        ? new Date(Number(resetHeader) * 1000).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
        : undefined;

    if (profileRes.status === 404 || reposRes.status === 404) {
      return {
        profile: null,
        repos: [],
        rateRemaining,
        error: {
          kind: 'not-found',
          status: 404,
          message: `No public GitHub account was found for "${username}". Check the spelling in src/config/site.ts and try again.`,
        },
      };
    }

    if (
      profileRes.status === 403 ||
      reposRes.status === 403 ||
      profileRes.status === 429 ||
      reposRes.status === 429
    ) {
      return {
        profile: null,
        repos: [],
        rateRemaining: 0,
        error: {
          kind: 'rate-limit',
          status: reposRes.status,
          resetAt,
          message: resetAt
            ? `GitHub's unauthenticated public API rate limit was reached. Try again after ${resetAt}.`
            : "GitHub's unauthenticated public API rate limit was reached. Please wait a few minutes and retry.",
        },
      };
    }

    if (!reposRes.ok) {
      return {
        profile: null,
        repos: [],
        rateRemaining,
        error: {
          kind: 'http',
          status: reposRes.status,
          message: `GitHub returned an unexpected response (${reposRes.status}). Please try again.`,
        },
      };
    }

    const reposData = (await reposRes.json()) as RawGitHubRepo[];
    let profile: GitHubFetchResult['profile'] = null;

    if (profileRes.ok) {
      const p = (await profileRes.json()) as {
        login: string;
        name: string | null;
        bio: string | null;
        avatar_url: string | null;
        html_url: string;
        public_repos: number;
        followers: number;
      };
      profile = {
        login: p.login,
        name: p.name,
        bio: p.bio,
        avatarUrl: sanitizeExternalUrl(p.avatar_url),
        htmlUrl: sanitizeExternalUrl(p.html_url) ?? `https://github.com/${cleanUser}`,
        publicRepos: p.public_repos ?? 0,
        followers: p.followers ?? 0,
      };
    }

    return {
      profile,
      repos: Array.isArray(reposData) ? reposData.filter((r) => !r.private) : [],
      rateRemaining,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      profile: null,
      repos: [],
      rateRemaining: null,
      error: {
        kind: 'network',
        message:
          'Unable to reach the GitHub API right now. Check your internet connection or try again in a moment.',
      },
    };
  }
}

export async function fetchRepositoryMarkdown(
  fullRepo: string,
  path: string,
  branch: string,
  signal?: AbortSignal,
): Promise<{ content?: string; error?: string; sourceUrl: string }> {
  const safePath = path.replace(/^\/+/, '');
  const sourceUrl = `https://github.com/${fullRepo}/blob/${encodeURIComponent(branch)}/${safePath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
  const rawUrl = `https://raw.githubusercontent.com/${fullRepo}/${encodeURIComponent(
    branch,
  )}/${safePath.split('/').map(encodeURIComponent).join('/')}`;

  try {
    const res = await fetch(rawUrl, { signal });
    if (res.status === 404) {
      return { error: `Document "${safePath}" was not found on branch "${branch}".`, sourceUrl };
    }
    if (!res.ok) {
      return { error: `Could not load document (HTTP ${res.status}).`, sourceUrl };
    }
    const text = await res.text();
    return { content: text.slice(0, 60000), sourceUrl };
  } catch {
    return { error: 'Network error while fetching this public Markdown file.', sourceUrl };
  }
}

export async function fetchSinglePublicRepo(
  fullRepo: string,
  signal?: AbortSignal,
): Promise<{ repo?: RawGitHubRepo; error?: string }> {
  const parts = fullRepo.split('/');
  if (parts.length !== 2) {
    return { error: 'Use the format owner/repo (or a full github.com repository URL).' };
  }
  const safeUrl = `https://api.github.com/repos/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}`;
  try {
    const res = await fetch(safeUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      signal,
    });
    if (res.status === 404) {
      return { error: `Public repository "${fullRepo}" was not found or is private.` };
    }
    if (res.status === 403 || res.status === 429) {
      return { error: 'GitHub API rate limit reached. Try again shortly.' };
    }
    if (!res.ok) {
      return { error: `Could not fetch "${fullRepo}" (HTTP ${res.status}).` };
    }
    const repo = (await res.json()) as RawGitHubRepo;
    if (repo.private) {
      return { error: `"${fullRepo}" is private and cannot be shown on a public portfolio.` };
    }
    return { repo };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    return { error: 'Network error while validating that repository on GitHub.' };
  }
}

export async function fetchLinkedRepositories(
  entries: ExternalRepoEntry[],
  signal?: AbortSignal,
): Promise<{ repos: RawGitHubRepo[]; failed: string[] }> {
  if (entries.length === 0) {
    return { repos: [], failed: [] };
  }

  const settled = await Promise.allSettled(
    entries.map((entry) => fetchSinglePublicRepo(entry.fullRepo, signal)),
  );

  const repos: RawGitHubRepo[] = [];
  const failed: string[] = [];

  settled.forEach((result, idx) => {
    if (result.status === 'fulfilled' && result.value.repo) {
      repos.push(result.value.repo);
    } else {
      failed.push(entries[idx].fullRepo);
    }
  });

  return { repos, failed };
}
