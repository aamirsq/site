import {
  Check,
  Copy,
  Download,
  Link2,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  ExternalRepoEntry,
  ProjectCategory,
  ProjectItem,
  SiteConfig,
  SiteConfigOverrides,
} from '../types/portfolio';
import { generateSiteConfigCode, parseGitHubRepoRef } from '../utils/catalogConfig';
import { fetchSinglePublicRepo } from '../utils/github';
import { sanitizeExternalUrl } from '../utils/sharing';

interface CatalogEditorDrawerProps {
  open: boolean;
  effectiveConfig: SiteConfig;
  projects: ProjectItem[];
  hasLocalOverrides: boolean;
  onClose: () => void;
  onUpdateOverrides: (updater: (prev: SiteConfigOverrides) => SiteConfigOverrides) => void;
  onResetOverrides: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: ProjectCategory; label: string }> = [
  { value: 'games', label: 'Games' },
  { value: 'projects', label: 'Projects' },
  { value: 'tools', label: 'Tools' },
  { value: 'documents', label: 'Documents' },
];

export function CatalogEditorDrawer({
  open,
  effectiveConfig,
  projects,
  hasLocalOverrides,
  onClose,
  onUpdateOverrides,
  onResetOverrides,
}: CatalogEditorDrawerProps) {
  const [tab, setTab] = useState<'profile' | 'repos'>('repos');
  const [repoInput, setRepoInput] = useState('');
  const [repoCategory, setRepoCategory] = useState<ProjectCategory>('projects');
  const [repoDesc, setRepoDesc] = useState('');
  const [repoDemo, setRepoDemo] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkSuccess, setLinkSuccess] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleLinkRepo = async (event: React.FormEvent) => {
    event.preventDefault();
    setLinkError(null);
    setLinkSuccess(null);

    const parsed = parseGitHubRepoRef(repoInput);
    if (!parsed) {
      setLinkError('Enter a valid public GitHub repository (e.g. mrdoob/three.js or full GitHub URL).');
      return;
    }

    const exists = effectiveConfig.externalRepos.some(
      (entry) => entry.fullRepo.toLowerCase() === parsed.toLowerCase(),
    );
    if (exists) {
      setLinkError(`"${parsed}" is already linked in your catalog.`);
      return;
    }

    const cleanDemo = repoDemo.trim() ? sanitizeExternalUrl(repoDemo.trim()) : null;
    if (repoDemo.trim() && !cleanDemo) {
      setLinkError('Demo URL must start with https:// or http://.');
      return;
    }

    setLinkBusy(true);
    const result = await fetchSinglePublicRepo(parsed);
    setLinkBusy(false);

    if (result.error || !result.repo) {
      setLinkError(result.error ?? 'Could not validate that repository.');
      return;
    }

    const newEntry: ExternalRepoEntry = {
      fullRepo: result.repo.full_name,
      category: repoCategory,
      ...(repoDesc.trim() ? { description: repoDesc.trim() } : {}),
      ...(cleanDemo ? { demoUrl: cleanDemo } : {}),
    };

    onUpdateOverrides((prev) => ({
      ...prev,
      externalRepos: [...(prev.externalRepos ?? effectiveConfig.externalRepos), newEntry],
    }));

    setRepoInput('');
    setRepoDesc('');
    setRepoDemo('');
    setLinkSuccess(`Linked ${result.repo.full_name} under ${repoCategory}.`);
  };

  const handleRemoveExternal = (fullRepo: string) => {
    onUpdateOverrides((prev) => ({
      ...prev,
      externalRepos: (prev.externalRepos ?? effectiveConfig.externalRepos).filter(
        (entry) => entry.fullRepo.toLowerCase() !== fullRepo.toLowerCase(),
      ),
    }));
  };

  const handleUpdateExternalCategory = (fullRepo: string, category: ProjectCategory) => {
    onUpdateOverrides((prev) => ({
      ...prev,
      externalRepos: (prev.externalRepos ?? effectiveConfig.externalRepos).map((entry) =>
        entry.fullRepo.toLowerCase() === fullRepo.toLowerCase()
          ? { ...entry, category }
          : entry,
      ),
    }));
  };

  const handleReassignRepoCategory = (project: ProjectItem, category: ProjectCategory) => {
    const key = project.fullName.toLowerCase();
    onUpdateOverrides((prev) => ({
      ...prev,
      categoryOverrides: {
        ...(prev.categoryOverrides ?? effectiveConfig.categoryOverrides),
        [key]: category,
      },
    }));
  };

  const handleCopyConfig = async () => {
    const code = generateSiteConfigCode(effectiveConfig);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setLinkError('Clipboard permission blocked — use Download site.ts instead.');
    }
  };

  const handleDownloadConfig = () => {
    const code = generateSiteConfigCode(effectiveConfig);
    const blob = new Blob([code], { type: 'text/typescript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'site.ts';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-editor-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0D1018]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-black/8 px-6 py-5 dark:border-white/10">
          <div>
            <h2
              id="catalog-editor-title"
              className="font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]"
            >
              Edit &amp; Link Repositories
            </h2>
            <p className="mt-1 text-xs text-[#606060] dark:text-[#939CAD]">
              Preview changes live in your browser, then copy or download <code className="font-mono">site.ts</code> to commit permanently.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor drawer"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/12 dark:text-[#F3F5F8] dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="border-b border-black/8 px-6 py-3 dark:border-white/10">
          <div className="inline-flex rounded-xl border border-black/10 bg-[#F3F5F8] p-1 dark:border-white/10 dark:bg-[#11151E]">
            <button
              type="button"
              onClick={() => setTab('repos')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === 'repos'
                  ? 'bg-[#090909] text-white dark:bg-[#4D73FF]'
                  : 'text-[#4B525F] hover:text-[#090909] dark:text-[#C5CCD8] dark:hover:text-white'
              }`}
            >
              Link &amp; Categorize Repos
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === 'profile'
                  ? 'bg-[#090909] text-white dark:bg-[#4D73FF]'
                  : 'text-[#4B525F] hover:text-[#090909] dark:text-[#C5CCD8] dark:hover:text-white'
              }`}
            >
              Edit Profile &amp; Copy
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'repos' ? (
            <div className="space-y-6">
              {/* Link External Repo Form */}
              <form
                onSubmit={handleLinkRepo}
                className="space-y-3 rounded-2xl border border-black/8 bg-[#F3F5F8] p-4 dark:border-white/10 dark:bg-[#11151E]"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  <Link2 className="h-3.5 w-3.5 text-[#2648D6] dark:text-[#7DA0FF]" />
                  <span>Link another public GitHub repository</span>
                </div>

                <div>
                  <label htmlFor="link-repo-ref" className="mb-1 block text-[11px] font-medium text-[#606060] dark:text-[#939CAD]">
                    Repository (owner/repo or GitHub URL)
                  </label>
                  <input
                    id="link-repo-ref"
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    placeholder="e.g. mrdoob/three.js or https://github.com/..."
                    className="min-h-9 w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 font-mono text-xs text-[#090909] placeholder:text-[#606060]/65 dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="link-repo-category" className="mb-1 block text-[11px] font-medium text-[#606060] dark:text-[#939CAD]">
                      Catalog category
                    </label>
                    <select
                      id="link-repo-category"
                      value={repoCategory}
                      onChange={(e) => setRepoCategory(e.target.value as ProjectCategory)}
                      className="min-h-9 w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                    >
                      {CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="link-repo-demo" className="mb-1 block text-[11px] font-medium text-[#606060] dark:text-[#939CAD]">
                      Live demo URL (optional)
                    </label>
                    <input
                      id="link-repo-demo"
                      type="url"
                      value={repoDemo}
                      onChange={(e) => setRepoDemo(e.target.value)}
                      placeholder="https://..."
                      className="min-h-9 w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 font-mono text-xs text-[#090909] placeholder:text-[#606060]/65 dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="link-repo-desc" className="mb-1 block text-[11px] font-medium text-[#606060] dark:text-[#939CAD]">
                    Custom description (optional)
                  </label>
                  <input
                    id="link-repo-desc"
                    type="text"
                    value={repoDesc}
                    onChange={(e) => setRepoDesc(e.target.value)}
                    placeholder="Leave blank to use GitHub repository description"
                    className="min-h-9 w-full rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs text-[#090909] placeholder:text-[#606060]/65 dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                  />
                </div>

                {linkError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {linkError}
                  </p>
                )}
                {linkSuccess && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400" role="status">
                    {linkSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={linkBusy}
                  className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#2648D6] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D39B0] disabled:opacity-60 dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{linkBusy ? 'Checking GitHub…' : 'Link Repository'}</span>
                </button>
              </form>

              {/* Linked External Repos List */}
              <div>
                <h3 className="text-xs font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  Linked External Repositories ({effectiveConfig.externalRepos.length})
                </h3>
                {effectiveConfig.externalRepos.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-black/12 px-4 py-4 text-xs text-[#606060] dark:border-white/12 dark:text-[#939CAD]">
                    No extra external repositories linked yet. Paste any public GitHub repo above to add it right into your Runway, Board, and Orbit catalog.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {effectiveConfig.externalRepos.map((entry) => (
                      <li
                        key={entry.fullRepo}
                        className="flex items-center justify-between gap-2 rounded-xl border border-black/8 bg-white p-3 dark:border-white/10 dark:bg-[#11151E]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-medium text-[#090909] dark:text-[#F3F5F8]">
                            {entry.fullRepo}
                          </p>
                          {entry.description && (
                            <p className="truncate text-[11px] text-[#606060] dark:text-[#939CAD]">
                              {entry.description}
                            </p>
                          )}
                        </div>
                        <select
                          aria-label={`Category for ${entry.fullRepo}`}
                          value={entry.category}
                          onChange={(e) =>
                            handleUpdateExternalCategory(
                              entry.fullRepo,
                              e.target.value as ProjectCategory,
                            )
                          }
                          className="min-h-8 rounded-lg border border-black/10 bg-[#F3F5F8] px-2 py-1 text-[11px] text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                        >
                          {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleRemoveExternal(entry.fullRepo)}
                          aria-label={`Unlink ${entry.fullRepo}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-[#606060] hover:text-rose-600 dark:border-white/12 dark:text-[#939CAD] dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Quick Category Editor for Existing Catalog Repos */}
              {projects.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#090909] dark:text-[#F3F5F8]">
                    Organize Existing Catalog ({projects.length})
                  </h3>
                  <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                    {projects.map((project) => (
                      <li
                        key={project.fullName}
                        className="flex items-center justify-between gap-2 rounded-xl border border-black/8 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#11151E]"
                      >
                        <span className="truncate font-mono text-xs text-[#090909] dark:text-[#F3F5F8]">
                          {project.name}
                        </span>
                        <select
                          aria-label={`Catalog category for ${project.name}`}
                          value={project.category}
                          onChange={(e) =>
                            handleReassignRepoCategory(
                              project,
                              e.target.value as ProjectCategory,
                            )
                          }
                          className="min-h-8 rounded-lg border border-black/10 bg-[#F3F5F8] px-2 py-1 text-[11px] text-[#090909] dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8]"
                        >
                          {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {(
                [
                  { key: 'siteTitle', label: 'Brand Name', placeholder: 'Earendel' },
                  { key: 'ownerName', label: 'Owner / Studio Label', placeholder: 'Aamir Q. · Earendel Lab' },
                  { key: 'heroHeadline', label: 'Hero Headline', placeholder: 'Games & Code, From Far Starlight' },
                  { key: 'githubUsername', label: 'Primary GitHub Username', placeholder: 'aamirsq' },
                  { key: 'websiteRepo', label: 'Website Repository Name', placeholder: 'earendel-portfolio' },
                  { key: 'featuredRepo', label: 'Featured Repository Name', placeholder: 'Gamz' },
                ] as const
              ).map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label
                    htmlFor={`editor-${key}`}
                    className="mb-1 block text-xs font-medium text-[#4B525F] dark:text-[#C5CCD8]"
                  >
                    {label}
                  </label>
                  <input
                    id={`editor-${key}`}
                    type="text"
                    value={effectiveConfig[key]}
                    placeholder={placeholder}
                    onChange={(e) =>
                      onUpdateOverrides((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="min-h-10 w-full rounded-xl border border-black/10 bg-[#F3F5F8] px-3 py-2 text-xs text-[#090909] dark:border-white/12 dark:bg-[#11151E] dark:text-[#F3F5F8]"
                  />
                </div>
              ))}

              <div>
                <label
                  htmlFor="editor-intro"
                  className="mb-1 block text-xs font-medium text-[#4B525F] dark:text-[#C5CCD8]"
                >
                  Introduction Copy
                </label>
                <textarea
                  id="editor-intro"
                  rows={4}
                  value={effectiveConfig.intro}
                  onChange={(e) =>
                    onUpdateOverrides((prev) => ({ ...prev, intro: e.target.value }))
                  }
                  className="w-full rounded-xl border border-black/10 bg-[#F3F5F8] px-3 py-2 text-xs leading-relaxed text-[#090909] dark:border-white/12 dark:bg-[#11151E] dark:text-[#F3F5F8]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Export Actions */}
        <div className="space-y-2.5 border-t border-black/8 bg-[#F9FAFC] px-6 py-4 dark:border-white/10 dark:bg-[#090B10]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyConfig}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#090909] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCode ? 'Copied site.ts' : 'Copy site.ts'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadConfig}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white px-3 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#11151E] dark:text-[#F3F5F8] dark:hover:bg-[#1A202D]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download site.ts</span>
            </button>
          </div>

          {hasLocalOverrides && (
            <button
              type="button"
              onClick={onResetOverrides}
              className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[#606060] transition-colors hover:text-rose-600 dark:text-[#939CAD] dark:hover:text-rose-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset local browser edits to src/config/site.ts</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
