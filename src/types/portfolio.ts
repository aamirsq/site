export type ProjectCategory = 'games' | 'projects' | 'tools' | 'documents';

export interface DocumentEntry {
  /** Short unique identifier used by the reader modal. */
  id: string;
  /** Human-readable title shown in the Documents archive. */
  title: string;
  /** Repository name (must be owned by githubUsername unless fullRepo is set). */
  repo: string;
  /** Optional "owner/repo" override if pointing to another public repository. */
  fullRepo?: string;
  /** Repository-relative path to a public Markdown file (e.g. "README.md" or "docs/guide.md"). */
  path: string;
  /** Branch name; defaults to siteConfig.defaultBranch when omitted. */
  branch?: string;
  /** Brief description of why this document is worth reading. */
  summary: string;
  /** Quiet category label shown as unboxed metadata. */
  kind: 'README' | 'Design Note' | 'Architecture' | 'Guide' | 'Reference';
}

export interface ExternalRepoEntry {
  /** Public GitHub "owner/repo" reference. */
  fullRepo: string;
  /** Category bucket inside the portfolio catalog. */
  category: ProjectCategory;
  /** Optional custom description override. */
  description?: string;
  /** Optional explicit HTTPS/HTTP demo URL override. */
  demoUrl?: string;
}

export interface SiteConfigOverrides {
  siteTitle?: string;
  ownerName?: string;
  heroHeadline?: string;
  intro?: string;
  githubUsername?: string;
  websiteRepo?: string;
  featuredRepo?: string;
  categoryOverrides?: Record<string, ProjectCategory>;
  hiddenRepos?: string[];
  externalRepos?: ExternalRepoEntry[];
}

export interface SiteConfig {
  /** Display name / brand wordmark shown in the header and footer. */
  siteTitle: string;
  /** Your full name or studio label. */
  ownerName: string;
  /** Short headline tagline for the hero section. */
  heroHeadline: string;
  /** Editable introduction paragraph displayed on the landing section. */
  intro: string;
  /** Public GitHub username used to fetch repositories automatically. */
  githubUsername: string;
  /** Name of the GitHub repository hosting this portfolio website. */
  websiteRepo: string;
  /** Default branch used by GitHub Actions and raw README links. */
  defaultBranch: string;
  /**
   * Optional custom domain (e.g. "projects.yourdomain.com").
   * Leave empty ("") to use the standard GitHub Pages URL:
   * https://<githubUsername>.github.io/<websiteRepo>/
   */
  customDomain: string;
  /**
   * Optional explicit production URL override. Leave empty ("") so it is
   * derived automatically from customDomain or githubUsername + websiteRepo.
   * Never put localhost or preview URLs here.
   */
  productionUrl: string;
  /** Repository name to highlight as the Featured Project (case-insensitive). */
  featuredRepo: string;
  /** Manually assign specific repositories (by name or "owner/repo") to a category. */
  categoryOverrides: Record<string, ProjectCategory>;
  /** Repositories to exclude from the public portfolio display (exact names). */
  hiddenRepos: string[];
  /** Additional public GitHub repositories from any user or org linked into the catalog. */
  externalRepos: ExternalRepoEntry[];
  /** Topics and keywords used to automatically classify repositories. */
  categoryKeywords: {
    games: string[];
    tools: string[];
    documents: string[];
  };
  /** Optional explicit allowlist of public documents to showcase. */
  documents: DocumentEntry[];
  /** Optional public links shown in the footer. Empty values are hidden. */
  socialLinks: {
    email?: string;
    website?: string;
    itch?: string;
    x?: string;
  };
}

export interface RawGitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count?: number;
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  private: boolean;
  has_pages: boolean;
  default_branch: string;
  pushed_at: string;
  updated_at: string;
  created_at: string;
  license?: {
    spdx_id?: string | null;
    name?: string | null;
  } | null;
}

export interface ProjectItem {
  id: number;
  name: string;
  fullName: string;
  description: string;
  repoUrl: string;
  demoUrl: string | null;
  demoSource: 'homepage' | 'pages' | null;
  language: string | null;
  topics: string[];
  category: ProjectCategory;
  stars: number;
  forks: number;
  isFork: boolean;
  isArchived: boolean;
  isFeatured: boolean;
  defaultBranch: string;
  updatedAt: string;
  pushedAt: string;
  licenseName: string | null;
}

export interface ConstellationNode {
  project: ProjectItem;
  x: number;
  y: number;
  radius: number;
  orbitRing: number;
  angle: number;
}

export interface ConstellationEdge {
  fromId: number;
  toId: number;
  strength: number;
  sharedLabel: string;
}

export interface ResolvedProductionUrl {
  url: string | null;
  source: 'custom-domain' | 'explicit' | 'github-pages' | 'pending';
  reason?: string;
  expectedExample: string;
}
