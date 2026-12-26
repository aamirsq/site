import {
  AlertCircle,
  BookOpen,
  Bookmark,
  Columns3,
  Gamepad2,
  GitBranch,
  Layers,
  List,
  Orbit,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import gamesArtwork from './assets/images/games_spotlight_art_1798104678841.jpg';
import toolsArtwork from './assets/images/tools_archive_art_1798104679415.jpg';
import { BoardView } from './components/BoardView';
import { CatalogEditorDrawer } from './components/CatalogEditorDrawer';
import { ConstellationView } from './components/ConstellationView';
import { DocumentsSection } from './components/DocumentsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProjectCard, ProjectListRow } from './components/ProjectCard';
import { ProjectModal } from './components/ProjectModal';
import { ReviewListDrawer } from './components/ReviewListDrawer';
import { RunwayStage } from './components/RunwayStage';
import { ShareSection } from './components/ShareSection';
import { siteConfig } from './config/site';
import type {
  ProjectCategory,
  ProjectItem,
  RawGitHubRepo,
  SiteConfigOverrides,
} from './types/portfolio';
import { applyExternalOverrides, mergeSiteConfig } from './utils/catalogConfig';
import {
  extractFilterFacets,
  fetchLinkedRepositories,
  fetchPublicGitHubPortfolio,
  filterAndSortProjects,
  type GitHubFetchError,
  isConfiguredUsername,
  normalizeRepos,
} from './utils/github';
import { toggleSavedId } from './utils/review';
import { resolveProductionUrl } from './utils/sharing';

type DiscoveryView = 'runway' | 'board' | 'orbit' | 'list';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof document === 'undefined') return 'dark';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });

  const [overrides, setOverrides] = useState<SiteConfigOverrides>(() => {
    try {
      const raw = localStorage.getItem('earendel-site-overrides');
      return raw ? (JSON.parse(raw) as SiteConfigOverrides) : {};
    } catch {
      return {};
    }
  });
  const [editorOpen, setEditorOpen] = useState(false);

  const effectiveConfig = useMemo(
    () => mergeSiteConfig(siteConfig, overrides),
    [overrides],
  );
  const hasLocalOverrides = Object.keys(overrides).length > 0;

  const [activeUsername, setActiveUsername] = useState<string>(effectiveConfig.githubUsername);
  const [primaryRawRepos, setPrimaryRawRepos] = useState<RawGitHubRepo[]>([]);
  const [linkedRawRepos, setLinkedRawRepos] = useState<RawGitHubRepo[]>([]);
  const [profileUrl, setProfileUrl] = useState<string>(
    isConfiguredUsername(effectiveConfig.githubUsername)
      ? `https://github.com/${effectiveConfig.githubUsername}`
      : 'https://github.com',
  );
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<GitHubFetchError | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [viewMode, setViewMode] = useState<DiscoveryView>('runway');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ProjectCategory | 'all'>('all');
  const [language, setLanguage] = useState('all');
  const [topic, setTopic] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'updated' | 'stars' | 'name'>('featured');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const [savedIds, setSavedIds] = useState<number[]>(() => {
    try {
      const raw =
        localStorage.getItem('earendel-review-list') ??
        localStorage.getItem('orrery-review-list');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : [];
    } catch {
      return [];
    }
  });
  const [reviewOpen, setReviewOpen] = useState(false);

  const [gamesImgFailed, setGamesImgFailed] = useState(false);
  const [toolsImgFailed, setToolsImgFailed] = useState(false);

  const hasConfiguredUser = isConfiguredUsername(activeUsername);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('earendel-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('earendel-review-list', JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      if (Object.keys(overrides).length === 0) {
        localStorage.removeItem('earendel-site-overrides');
      } else {
        localStorage.setItem('earendel-site-overrides', JSON.stringify(overrides));
      }
    } catch {
      // ignore storage errors
    }
  }, [overrides]);

  useEffect(() => {
    if (isConfiguredUsername(effectiveConfig.githubUsername)) {
      setActiveUsername(effectiveConfig.githubUsername);
    }
  }, [effectiveConfig.githubUsername]);

  useEffect(() => {
    if (!hasConfiguredUser) {
      setPrimaryRawRepos([]);
      setFetchError(null);
      setIsLoading(false);
      setProfileUrl('https://github.com');
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setFetchError(null);

    fetchPublicGitHubPortfolio(activeUsername, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result.error) {
          setFetchError(result.error);
          setPrimaryRawRepos([]);
        } else {
          setPrimaryRawRepos(result.repos);
          setProfileUrl(
            result.profile?.htmlUrl ?? `https://github.com/${encodeURIComponent(activeUsername)}`,
          );
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFetchError({
          kind: 'network',
          message: 'Unable to connect to GitHub right now. Please try again.',
        });
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [activeUsername, hasConfiguredUser, refreshTick]);

  const externalRepoKey = effectiveConfig.externalRepos
    .map((e) => e.fullRepo.toLowerCase())
    .sort()
    .join(',');

  useEffect(() => {
    if (effectiveConfig.externalRepos.length === 0) {
      setLinkedRawRepos([]);
      return;
    }

    const controller = new AbortController();
    fetchLinkedRepositories(effectiveConfig.externalRepos, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setLinkedRawRepos(res.repos);
        }
      })
      .catch(() => {
        // Ignore abort/network noise for optional external links
      });

    return () => controller.abort();
  }, [externalRepoKey, refreshTick]);

  const projects = useMemo(() => {
    const byFull = new Map<string, RawGitHubRepo>();
    for (const repo of primaryRawRepos) {
      byFull.set(repo.full_name.toLowerCase(), repo);
    }
    for (const repo of linkedRawRepos) {
      if (!byFull.has(repo.full_name.toLowerCase())) {
        byFull.set(repo.full_name.toLowerCase(), repo);
      }
    }
    const normalized = normalizeRepos([...byFull.values()], effectiveConfig);
    return applyExternalOverrides(normalized, effectiveConfig.externalRepos);
  }, [primaryRawRepos, linkedRawRepos, effectiveConfig]);

  const handleLoadUsername = useCallback((username: string) => {
    setActiveUsername(username);
    setCategory('all');
    setLanguage('all');
    setTopic('all');
    setQuery('');
  }, []);

  const handleToggleSave = useCallback((id: number) => {
    setSavedIds((prev) => toggleSavedId(prev, id));
  }, []);

  const facets = useMemo(() => extractFilterFacets(projects), [projects]);

  const filteredProjects = useMemo(
    () => filterAndSortProjects(projects, { query, category, language, topic, sortBy }),
    [projects, query, category, language, topic, sortBy],
  );

  const featuredProject = useMemo(
    () => projects.find((p) => p.isFeatured) ?? null,
    [projects],
  );

  const savedProjects = useMemo(
    () => projects.filter((p) => savedIds.includes(p.id)),
    [projects, savedIds],
  );

  const gamesProjects = useMemo(
    () => projects.filter((p) => p.category === 'games').slice(0, 6),
    [projects],
  );

  const toolsProjects = useMemo(
    () => projects.filter((p) => p.category === 'tools').slice(0, 4),
    [projects],
  );

  const docRepos = useMemo(
    () => projects.filter((p) => p.category === 'documents'),
    [projects],
  );

  const resolvedShareUrl = useMemo(
    () => resolveProductionUrl(effectiveConfig),
    [effectiveConfig],
  );

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setLanguage('all');
    setTopic('all');
    setSortBy('featured');
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#090909] dark:bg-[#090B10] dark:text-[#F3F5F8]">
      <Header siteTitle={effectiveConfig.siteTitle} githubProfileUrl={profileUrl} />

      <main>
        <Hero
          ownerName={effectiveConfig.ownerName}
          heroHeadline={effectiveConfig.heroHeadline}
          intro={effectiveConfig.intro}
          activeUsername={activeUsername}
          configuredUsername={effectiveConfig.githubUsername}
          githubProfileUrl={profileUrl}
          featuredProject={featuredProject}
          totalCount={facets.counts.all}
          gamesCount={facets.counts.games}
          toolsCount={facets.counts.tools}
          theme={theme}
          isLoading={isLoading}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onInspectFeatured={(proj) => setSelectedProject(proj)}
          onLoadUsername={handleLoadUsername}
          onRefresh={() => setRefreshTick((tick) => tick + 1)}
        />

        {/* Centerpiece: Marc Jacobs Runway + Taskly Board / Orbit / List Workspace */}
        <section
          id="runway"
          className="scroll-mt-24 border-b border-black/8 pb-16 pt-4 lg:pb-24 dark:border-white/10"
        >
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-sm font-medium text-[#2648D6] dark:text-[#7DA0FF]">
                  Interactive Showcase
                </p>
                <h2 className="section-heading mt-1 font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  Project <span className="font-editorial font-normal">Runway</span>
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/12 dark:bg-[#11151E] dark:text-[#F3F5F8] dark:hover:bg-[#1A202D]"
                >
                  <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit / Link Repo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReviewOpen(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/10 bg-white px-3.5 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/12 dark:bg-[#11151E] dark:text-[#F3F5F8] dark:hover:bg-[#1A202D]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>Review List</span>
                  <span className="font-mono tabular-nums text-[#2648D6] dark:text-[#7DA0FF]">
                    {savedProjects.length}
                  </span>
                </button>

                {/* View Mode Switcher */}
                <div
                  className="inline-flex rounded-xl border border-black/10 bg-white p-1 dark:border-white/12 dark:bg-[#11151E]"
                  role="tablist"
                  aria-label="Gallery view mode"
                >
                  {(
                    [
                      { id: 'runway', label: 'Runway', Icon: Layers },
                      { id: 'board', label: 'Board', Icon: Columns3 },
                      { id: 'orbit', label: 'Orbit', Icon: Orbit },
                      { id: 'list', label: 'List', Icon: List },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = viewMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setViewMode(id)}
                        className={`inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#090909] text-white dark:bg-[#4D73FF] dark:text-white'
                            : 'text-[#4B525F] hover:text-[#090909] dark:text-[#C5CCD8] dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Setup state when username is placeholder */}
            {!hasConfiguredUser && (
              <div className="rounded-3xl border border-black/8 bg-white p-8 shadow-[0_20px_50px_-28px_rgba(9,9,9,0.14)] lg:p-10 dark:border-white/10 dark:bg-[#11151E]">
                <h3 className="font-display text-2xl font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  Connect your public GitHub account
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
                  No fabricated repositories are shown here. Replace{' '}
                  <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-[#090909] dark:bg-white/10 dark:text-[#F3F5F8]">
                    YOUR_GITHUB_USERNAME
                  </code>{' '}
                  and{' '}
                  <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-[#090909] dark:bg-white/10 dark:text-[#F3F5F8]">
                    YOUR_WEBSITE_REPO
                  </code>{' '}
                  in{' '}
                  <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-[#090909] dark:bg-white/10 dark:text-[#F3F5F8]">
                    src/config/site.ts
                  </code>
                  , or load a live public account below to preview the Runway, Board, and Orbit
                  views right now.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {['mrdoob', 'phaserjs', 'godotengine'].map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => handleLoadUsername(example)}
                      className="inline-flex min-h-10 items-center rounded-xl border border-black/12 bg-[#F3F5F8] px-4 py-2 font-mono text-xs font-medium text-[#090909] transition-colors hover:border-[#2648D6] hover:text-[#2648D6] dark:border-white/15 dark:bg-[#090B10] dark:text-[#F3F5F8] dark:hover:border-[#4D73FF] dark:hover:text-[#7DA0FF]"
                    >
                      Try @{example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Loading State */}
            {hasConfiguredUser && isLoading && (
              <div
                className="grid gap-6 lg:grid-cols-3"
                aria-busy="true"
                aria-live="polite"
              >
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="h-64 animate-pulse rounded-3xl border border-black/8 bg-white/70 dark:border-white/10 dark:bg-[#11151E]"
                  />
                ))}
              </div>
            )}

            {/* Error State */}
            {hasConfiguredUser && !isLoading && fetchError && (
              <div
                className="rounded-3xl border border-rose-500/30 bg-white p-8 dark:bg-[#11151E]"
                role="alert"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]">
                      {fetchError.kind === 'rate-limit'
                        ? 'GitHub API rate limit reached'
                        : fetchError.kind === 'not-found'
                          ? 'GitHub user not found'
                          : 'Could not load repositories'}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                      {fetchError.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => setRefreshTick((t) => t + 1)}
                      className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#2648D6] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D39B0]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Loaded Workspace */}
            {hasConfiguredUser && !isLoading && !fetchError && (
              <div id="catalog" className="scroll-mt-24">
                {/* Filter Bar */}
                <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-black/8 bg-white p-4 dark:border-white/10 dark:bg-[#11151E]">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      role="group"
                      aria-label="Filter by category"
                    >
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'games', label: 'Games' },
                          { id: 'projects', label: 'Projects' },
                          { id: 'tools', label: 'Tools' },
                          { id: 'documents', label: 'Documents' },
                        ] as const
                      ).map((tab) => {
                        const active = category === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setCategory(tab.id)}
                            className={`inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#2648D6] text-white dark:bg-[#4D73FF]'
                                : 'text-[#4B525F] hover:bg-[#EDF1F6] hover:text-[#090909] dark:text-[#C5CCD8] dark:hover:bg-white/10 dark:hover:text-white'
                            }`}
                          >
                            <span>{tab.label}</span>
                            <span className="font-mono text-[11px] tabular-nums opacity-80">
                              {facets.counts[tab.id]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full lg:max-w-xs">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#606060] dark:text-[#939CAD]"
                        aria-hidden="true"
                      />
                      <label htmlFor="project-search" className="sr-only">
                        Search repositories
                      </label>
                      <input
                        id="project-search"
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search repositories…"
                        className="min-h-9 w-full rounded-xl border border-black/10 bg-[#F3F5F8] pl-9 pr-3 text-xs text-[#090909] placeholder:text-[#606060]/70 dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8] dark:placeholder:text-[#939CAD]/70"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-black/6 pt-3 text-xs dark:border-white/8">
                    <span className="inline-flex items-center gap-1.5 text-[#606060] dark:text-[#939CAD]">
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      Filters
                    </span>

                    <label htmlFor="filter-language" className="sr-only">
                      Filter by language
                    </label>
                    <select
                      id="filter-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="min-h-8 rounded-lg border border-black/10 bg-[#F3F5F8] px-2.5 py-1 text-xs text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                    >
                      <option value="all">All languages</option>
                      {facets.languages.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>

                    <label htmlFor="filter-topic" className="sr-only">
                      Filter by topic
                    </label>
                    <select
                      id="filter-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="min-h-8 rounded-lg border border-black/10 bg-[#F3F5F8] px-2.5 py-1 text-xs text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                    >
                      <option value="all">All topics</option>
                      {facets.topics.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <label htmlFor="sort-projects" className="sr-only">
                      Sort repositories
                    </label>
                    <select
                      id="sort-projects"
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as 'featured' | 'updated' | 'stars' | 'name')
                      }
                      className="min-h-8 rounded-lg border border-black/10 bg-[#F3F5F8] px-2.5 py-1 text-xs text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                    >
                      <option value="featured">Sort: Featured</option>
                      <option value="updated">Sort: Recently updated</option>
                      <option value="stars">Sort: Most starred</option>
                      <option value="name">Sort: Name (A–Z)</option>
                    </select>

                    {(query || category !== 'all' || language !== 'all' || topic !== 'all') && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="ml-auto text-xs font-medium text-[#2648D6] hover:opacity-80 dark:text-[#7DA0FF]"
                      >
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Active View Mode */}
                {filteredProjects.length === 0 ? (
                  <div className="rounded-3xl border border-black/8 bg-white p-12 text-center dark:border-white/10 dark:bg-[#11151E]">
                    <p className="font-display text-xl font-semibold text-[#090909] dark:text-[#F3F5F8]">
                      No matching repositories
                    </p>
                    <p className="mt-2 text-sm text-[#606060] dark:text-[#939CAD]">
                      Try clearing a filter or searching with another term.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-[#2648D6] px-4 py-2 text-xs font-medium text-white"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : viewMode === 'runway' ? (
                  <RunwayStage
                    projects={filteredProjects}
                    savedIds={savedIds}
                    onToggleSave={handleToggleSave}
                    onSelectProject={(proj) => setSelectedProject(proj)}
                    onOpenReviewList={() => setReviewOpen(true)}
                  />
                ) : viewMode === 'board' ? (
                  <BoardView
                    projects={filteredProjects}
                    onSelectProject={(proj) => setSelectedProject(proj)}
                  />
                ) : viewMode === 'orbit' ? (
                  <ConstellationView
                    projects={filteredProjects}
                    onSelectProject={(proj) => setSelectedProject(proj)}
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-black/8 bg-white px-6 py-2 dark:border-white/10 dark:bg-[#11151E]">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-black/10 text-xs font-medium text-[#606060] dark:border-white/10 dark:text-[#939CAD]">
                          <th className="py-3 pr-4">Repository</th>
                          <th className="hidden py-3 pr-4 sm:table-cell">Category</th>
                          <th className="hidden py-3 pr-4 md:table-cell">Language</th>
                          <th className="hidden py-3 pr-4 text-right lg:table-cell">Stars</th>
                          <th className="hidden py-3 pr-4 lg:table-cell">Updated</th>
                          <th className="py-3 text-right">Links</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProjects.map((project) => (
                          <ProjectListRow
                            key={project.id}
                            project={project}
                            onSelect={(proj) => setSelectedProject(proj)}
                          />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Taskly-inspired 3-Column Capability Highlight Strip */}
        <section className="border-b border-black/8 py-16 lg:py-20 dark:border-white/10">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="section-heading font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
                Built to <span className="font-editorial font-normal">Stay Organized</span>
              </h2>
              <p className="mt-2.5 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                Automatic GitHub sync paired with editorial curation for games, tools, and reading
                notes.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  Icon: Gamepad2,
                  title: 'Games First',
                  body: 'Repositories tagged with game-dev topics rise to the front of the Runway and Board automatically.',
                },
                {
                  Icon: GitBranch,
                  title: 'Live GitHub Sync',
                  body: 'Newly pushed public repositories appear directly from the GitHub API—no hard-coded project list required.',
                },
                {
                  Icon: BookOpen,
                  title: 'Allowlisted Docs',
                  body: 'Only public READMEs and explicitly listed Markdown guides are displayed, rendered safely without raw HTML.',
                },
              ].map(({ Icon, title, body }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-black/8 bg-white p-7 text-center shadow-[0_8px_28px_-20px_rgba(9,9,9,0.2)] dark:border-white/10 dark:bg-[#11151E]"
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF1F6] text-[#2648D6] dark:bg-[#1D2842] dark:text-[#7DA0FF]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#090909] dark:text-[#F3F5F8]">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Games Priority Spotlight Section */}
        <section
          id="games"
          className="scroll-mt-24 border-b border-black/8 py-16 lg:py-24 dark:border-white/10"
        >
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="overflow-hidden rounded-3xl border border-black/8 bg-[#090B10] shadow-[0_24px_60px_-28px_rgba(9,9,9,0.35)] dark:border-white/10">
              <div className="relative h-64 w-full sm:h-72 lg:h-80">
                {!gamesImgFailed ? (
                  <img
                    src={gamesArtwork}
                    alt="Minimalist geometric basalt monoliths reflected in dark water at dusk"
                    referrerPolicy="no-referrer"
                    onError={() => setGamesImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#090B10] via-[#1D2842] to-[#090B10]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 lg:p-10">
                  <p className="text-sm font-medium text-[#B7C6E2]">Featured Collection</p>
                  <h2 className="section-heading mt-1 font-display font-semibold text-white">
                    Games &amp; <span className="font-editorial font-normal">Interactive Worlds</span>
                  </h2>
                  <p className="mt-2 max-w-xl text-sm text-white/80">
                    Repositories tagged with game-dev topics automatically receive priority
                    placement in this showcase and on the Runway.
                  </p>
                </div>
              </div>
            </div>

            {gamesProjects.length > 0 ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {gamesProjects.map((game) => (
                  <ProjectCard
                    key={game.id}
                    project={game}
                    emphasized
                    onSelect={(proj) => setSelectedProject(proj)}
                  />
                ))}
              </div>
            ) : (
              <p className="mt-6 text-sm text-[#606060] dark:text-[#939CAD]">
                {hasConfiguredUser
                  ? 'No repositories in the Games category matched yet. Add a topic like "game" on GitHub or assign overrides in src/config/site.ts.'
                  : 'Connect your GitHub username to surface your playable games prominently here.'}
              </p>
            )}
          </div>
        </section>

        {/* Tools & Utilities Editorial Split Section */}
        <section className="border-b border-black/8 py-16 lg:py-24 dark:border-white/10">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="grid items-stretch gap-10 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="text-sm font-medium text-[#2648D6] dark:text-[#7DA0FF]">
                  Utilities &amp; Foundations
                </p>
                <h2 className="section-heading mt-2 font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  Tools &amp; <span className="font-editorial font-normal">Experiments</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
                  Command-line helpers, graphics pipelines, libraries, and reusable templates built
                  alongside game and software work.
                </p>

                {toolsProjects.length > 0 ? (
                  <div className="mt-8 grid gap-5 sm:grid-cols-2">
                    {toolsProjects.map((tool) => (
                      <ProjectCard
                        key={tool.id}
                        project={tool}
                        onSelect={(proj) => setSelectedProject(proj)}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-[#606060] dark:text-[#939CAD]">
                    {hasConfiguredUser
                      ? 'No repositories are currently classified as Tools. Tag repos with "tool", "cli", or "library", or set categoryOverrides in src/config/site.ts.'
                      : 'Once your GitHub username is configured, public tools and libraries will automatically populate this grid.'}
                  </p>
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="h-full min-h-[260px] overflow-hidden rounded-3xl border border-black/8 bg-[#11151E] dark:border-white/10">
                  {!toolsImgFailed ? (
                    <img
                      src={toolsArtwork}
                      alt="Precision brushed titanium drafting compass beside a glass prism"
                      referrerPolicy="no-referrer"
                      onError={() => setToolsImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#11151E] to-[#1D2842] p-8 text-center">
                      <p className="font-serif text-xl italic text-white">Tools &amp; Craft</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <DocumentsSection
          documents={effectiveConfig.documents}
          githubUsername={activeUsername}
          defaultBranch={effectiveConfig.defaultBranch}
          docRepos={docRepos}
          onSelectRepo={(repo) => setSelectedProject(repo)}
        />

        <ShareSection siteTitle={effectiveConfig.siteTitle} resolved={resolvedShareUrl} />
      </main>

      <footer className="border-t border-black/8 py-10 dark:border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 text-xs text-[#606060] sm:flex-row sm:items-center lg:px-8 dark:text-[#939CAD]">
          <p>
            <span className="font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
              {effectiveConfig.siteTitle}
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{effectiveConfig.ownerName}</span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#090909] dark:hover:text-white"
            >
              GitHub
            </a>
            {siteConfig.socialLinks.itch && (
              <a
                href={siteConfig.socialLinks.itch}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#090909] dark:hover:text-white"
              >
                itch.io
              </a>
            )}
            {siteConfig.socialLinks.website && (
              <a
                href={siteConfig.socialLinks.website}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#090909] dark:hover:text-white"
              >
                Website
              </a>
            )}
            {siteConfig.socialLinks.email && (
              <a
                href={`mailto:${siteConfig.socialLinks.email}`}
                className="hover:text-[#090909] dark:hover:text-white"
              >
                Email
              </a>
            )}
            <a href="#top" className="hover:text-[#090909] dark:hover:text-white">
              Back to top
            </a>
          </div>
        </div>
      </footer>

      <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />

      <ReviewListDrawer
        open={reviewOpen}
        savedProjects={savedProjects}
        onClose={() => setReviewOpen(false)}
        onRemove={handleToggleSave}
        onClearAll={() => setSavedIds([])}
        onInspect={(proj) => setSelectedProject(proj)}
      />

      <CatalogEditorDrawer
        open={editorOpen}
        effectiveConfig={effectiveConfig}
        projects={projects}
        hasLocalOverrides={hasLocalOverrides}
        onClose={() => setEditorOpen(false)}
        onUpdateOverrides={(updater) => setOverrides((prev) => updater(prev))}
        onResetOverrides={() => setOverrides({})}
      />

      <OfflineIndicator />
    </div>
  );
}
