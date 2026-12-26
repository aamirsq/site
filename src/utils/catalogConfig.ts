import type {
  ExternalRepoEntry,
  ProjectCategory,
  SiteConfig,
  SiteConfigOverrides,
} from '../types/portfolio';
import { sanitizeExternalUrl } from './sharing';

const VALID_CATEGORIES = new Set<ProjectCategory>(['games', 'projects', 'tools', 'documents']);

/**
 * Parses "owner/repo", "github.com/owner/repo", or "https://github.com/owner/repo.git"
 * into a normalized "owner/repo" string. Returns null for invalid or non-GitHub inputs.
 */
export function parseGitHubRepoRef(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let path = trimmed;

  // Accept full GitHub URLs
  if (/^https?:\/\//i.test(path) || /^github\.com\//i.test(path)) {
    try {
      const normalized = /^https?:\/\//i.test(path) ? path : `https://${path}`;
      const parsed = new URL(normalized);
      if (parsed.hostname.toLowerCase() !== 'github.com' && parsed.hostname.toLowerCase() !== 'www.github.com') {
        return null;
      }
      path = parsed.pathname.replace(/^\/+/, '');
    } catch {
      return null;
    }
  }

  // Strip trailing slashes, .git suffix, and extra subpaths (e.g. /tree/main)
  const parts = path.split('/').filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0].trim();
  const repo = parts[1].trim().replace(/\.git$/i, '');

  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(owner)) return null;
  if (!/^[a-z\d._-]{1,100}$/i.test(repo) || repo === '.' || repo === '..') return null;

  return `${owner}/${repo}`;
}

/**
 * Safely merges persisted browser overrides on top of the base src/config/site.ts.
 */
export function mergeSiteConfig(
  base: SiteConfig,
  overrides: SiteConfigOverrides | null,
): SiteConfig {
  if (!overrides) return base;

  const safeOverrides: Record<string, ProjectCategory> = { ...base.categoryOverrides };
  if (overrides.categoryOverrides && typeof overrides.categoryOverrides === 'object') {
    for (const [key, value] of Object.entries(overrides.categoryOverrides)) {
      if (key.trim() && VALID_CATEGORIES.has(value)) {
        safeOverrides[key.toLowerCase()] = value;
      }
    }
  }

  const externalRepos: ExternalRepoEntry[] = Array.isArray(overrides.externalRepos)
    ? overrides.externalRepos
        .map((entry): ExternalRepoEntry | null => {
          if (!entry || typeof entry.fullRepo !== 'string') return null;
          const cleanRef = parseGitHubRepoRef(entry.fullRepo);
          if (!cleanRef) return null;
          const category = VALID_CATEGORIES.has(entry.category) ? entry.category : 'projects';
          const description =
            typeof entry.description === 'string' && entry.description.trim()
              ? entry.description.trim().slice(0, 280)
              : undefined;
          const demoUrl =
            typeof entry.demoUrl === 'string' && entry.demoUrl.trim()
              ? sanitizeExternalUrl(entry.demoUrl) ?? undefined
              : undefined;
          return {
            fullRepo: cleanRef,
            category,
            ...(description ? { description } : {}),
            ...(demoUrl ? { demoUrl } : {}),
          };
        })
        .filter((entry): entry is ExternalRepoEntry => entry !== null)
    : base.externalRepos;

  const hiddenRepos = Array.isArray(overrides.hiddenRepos)
    ? overrides.hiddenRepos.filter((item): item is string => typeof item === 'string' && !!item.trim())
    : base.hiddenRepos;

  return {
    ...base,
    siteTitle:
      typeof overrides.siteTitle === 'string' && overrides.siteTitle.trim()
        ? overrides.siteTitle.trim()
        : base.siteTitle,
    ownerName:
      typeof overrides.ownerName === 'string' && overrides.ownerName.trim()
        ? overrides.ownerName.trim()
        : base.ownerName,
    heroHeadline:
      typeof overrides.heroHeadline === 'string' && overrides.heroHeadline.trim()
        ? overrides.heroHeadline.trim()
        : base.heroHeadline,
    intro:
      typeof overrides.intro === 'string' && overrides.intro.trim()
        ? overrides.intro.trim()
        : base.intro,
    githubUsername:
      typeof overrides.githubUsername === 'string' && overrides.githubUsername.trim()
        ? overrides.githubUsername.trim().replace(/^@/, '')
        : base.githubUsername,
    websiteRepo:
      typeof overrides.websiteRepo === 'string' && overrides.websiteRepo.trim()
        ? overrides.websiteRepo.trim()
        : base.websiteRepo,
    featuredRepo:
      typeof overrides.featuredRepo === 'string' ? overrides.featuredRepo.trim() : base.featuredRepo,
    categoryOverrides: safeOverrides,
    hiddenRepos,
    externalRepos,
  };
}

/**
 * Generates clean, valid TypeScript source code for src/config/site.ts so edits
 * made inside the browser Studio Drawer can be pasted or committed to GitHub.
 */
export function generateSiteConfigCode(config: SiteConfig): string {
  const json = JSON.stringify(config, null, 2);
  return `import type { SiteConfig } from '../types/portfolio';\n\nexport const siteConfig: SiteConfig = ${json};\n`;
}

/**
 * Deduplicates and merges raw external repositories onto a user's primary repo list,
 * applying optional custom descriptions, demo URLs, and category placement.
 */
export function applyExternalOverrides<
  T extends { fullName: string; name: string; description: string; demoUrl: string | null; demoSource: 'homepage' | 'pages' | null; category: ProjectCategory },
>(
  items: T[],
  externalRepos: ExternalRepoEntry[],
): T[] {
  const extByFull = new Map(
    externalRepos.map((entry) => [entry.fullRepo.toLowerCase(), entry]),
  );

  return items.map((item) => {
    const ext = extByFull.get(item.fullName.toLowerCase());
    if (!ext) return item;
    return {
      ...item,
      category: ext.category,
      description: ext.description ? ext.description : item.description,
      demoUrl: ext.demoUrl ? sanitizeExternalUrl(ext.demoUrl) : item.demoUrl,
      demoSource: ext.demoUrl ? 'homepage' : item.demoSource,
    };
  });
}
