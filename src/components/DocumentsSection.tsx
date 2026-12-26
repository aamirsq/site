import { ArrowUpRight, BookOpen, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import docsArtwork from '../assets/images/docs_monograph_art_1798104678623.jpg';
import type { DocumentEntry, ProjectItem } from '../types/portfolio';
import { fetchRepositoryMarkdown, isConfiguredUsername } from '../utils/github';
import { SafeMarkdown } from './SafeMarkdown';

interface DocumentsSectionProps {
  documents: DocumentEntry[];
  githubUsername: string;
  defaultBranch: string;
  docRepos: ProjectItem[];
  onSelectRepo: (repo: ProjectItem) => void;
}

export function DocumentsSection({
  documents,
  githubUsername,
  defaultBranch,
  docRepos,
  onSelectRepo,
}: DocumentsSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [activeDoc, setActiveDoc] = useState<DocumentEntry | null>(null);
  const [docContent, setDocContent] = useState<{
    loading: boolean;
    content?: string;
    error?: string;
    sourceUrl?: string;
  }>({ loading: false });

  useEffect(() => {
    if (!activeDoc) return;
    const controller = new AbortController();
    const owner = isConfiguredUsername(githubUsername) ? githubUsername : '';
    const fullRepo = activeDoc.fullRepo ?? (owner ? `${owner}/${activeDoc.repo}` : activeDoc.repo);
    const branch = activeDoc.branch ?? defaultBranch;

    setDocContent({ loading: true });
    fetchRepositoryMarkdown(fullRepo, activeDoc.path, branch, controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        setDocContent({
          loading: false,
          content: result.content,
          error: result.error,
          sourceUrl: result.sourceUrl,
        });
      }
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      controller.abort();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeDoc, githubUsername, defaultBranch]);

  const owner = isConfiguredUsername(githubUsername) ? githubUsername : '';

  return (
    <section
      id="documents"
      className="scroll-mt-24 border-b border-black/8 py-16 lg:py-24 dark:border-white/10"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="h-full min-h-[240px] overflow-hidden rounded-3xl border border-black/8 bg-[#11151E] dark:border-white/10">
              {!imageFailed ? (
                <img
                  src={docsArtwork}
                  alt="Open technical star atlas on a dark slate desk beside a brass straightedge"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#11151E] to-[#1D2842] p-8 text-center">
                  <p className="font-serif text-xl italic text-white">Selected Documents</p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-sm font-medium text-[#2648D6] dark:text-[#7DA0FF]">
              Curated Reading
            </p>
            <h2 className="section-heading mt-2 font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
              Documents &amp; <span className="font-editorial font-normal">Field Notes</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
              Only explicitly configured public Markdown files and repositories categorized as
              documents appear here. Unrelated repository files are never crawled or exposed
              automatically.
            </p>

            <div className="mt-8 divide-y divide-black/8 border-y border-black/8 dark:divide-white/10 dark:border-white/10">
              {documents.map((doc) => {
                const fullRepo = doc.fullRepo ?? (owner ? `${owner}/${doc.repo}` : doc.repo);
                const sourceUrl = `https://github.com/${fullRepo}/blob/${encodeURIComponent(
                  doc.branch ?? defaultBranch,
                )}/${doc.path.replace(/^\/+/, '')}`;

                return (
                  <div
                    key={doc.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-xs text-[#606060] dark:text-[#939CAD]">
                        <span className="font-medium text-[#090909] dark:text-[#DCE6FF]">
                          {doc.kind}
                        </span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono">{doc.repo}/{doc.path}</span>
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]">
                        {doc.title}
                      </h3>
                      <p className="mt-0.5 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                        {doc.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveDoc(doc)}
                        className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-white/10"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Read</span>
                      </button>
                      <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-[#2648D6] hover:opacity-80 dark:text-[#7DA0FF]"
                      >
                        <span>Source</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}

              {docRepos.map((repo) => (
                <div
                  key={repo.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-xs text-[#606060] dark:text-[#939CAD]">
                      <span className="font-medium text-[#090909] dark:text-[#DCE6FF]">
                        Repository Docs
                      </span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono">{repo.fullName}</span>
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]">
                      {repo.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                      {repo.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectRepo(repo)}
                      className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-white/10"
                    >
                      <span>Open README</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {documents.length === 0 && docRepos.length === 0 && (
                <div className="py-6 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                  <p className="font-medium text-[#090909] dark:text-[#F3F5F8]">
                    No curated documents configured yet.
                  </p>
                  <p className="mt-1.5 leading-relaxed">
                    Add public READMEs, game design notes, or architecture guides to the{' '}
                    <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-[#090909] dark:bg-white/10 dark:text-[#F3F5F8]">
                      documents
                    </code>{' '}
                    array inside{' '}
                    <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-xs text-[#090909] dark:bg-white/10 dark:text-[#F3F5F8]">
                      src/config/site.ts
                    </code>
                    . Any GitHub repository tagged with topics like{' '}
                    <code className="font-mono text-xs">docs</code>,{' '}
                    <code className="font-mono text-xs">notes</code>, or{' '}
                    <code className="font-mono text-xs">guide</code> will also appear here
                    automatically.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Reader Dialog */}
      {activeDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="document-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveDoc(null);
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl dark:border-white/12 dark:bg-[#11151E]">
            <div className="flex items-start justify-between gap-4 border-b border-black/8 p-6 dark:border-white/10">
              <div>
                <p className="font-mono text-xs text-[#606060] dark:text-[#939CAD]">
                  {activeDoc.repo}/{activeDoc.path}
                </p>
                <h3
                  id="document-modal-title"
                  className="mt-1 font-display text-2xl font-semibold text-[#090909] dark:text-[#F3F5F8]"
                >
                  {activeDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                aria-label="Close document reader"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 text-[#090909] hover:bg-[#EDF1F6] dark:border-white/15 dark:text-[#F3F5F8] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6">
              {docContent.loading && (
                <p className="text-sm text-[#606060] dark:text-[#939CAD]">Loading document…</p>
              )}
              {docContent.error && (
                <p className="text-sm text-rose-600 dark:text-rose-400">{docContent.error}</p>
              )}
              {docContent.content && <SafeMarkdown content={docContent.content} />}
            </div>

            {docContent.sourceUrl && (
              <div className="flex items-center justify-end border-t border-black/8 px-6 py-4 dark:border-white/10">
                <a
                  href={docContent.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2648D6] hover:opacity-80 dark:text-[#7DA0FF]"
                >
                  <span>View source on GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
