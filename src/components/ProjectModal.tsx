import { ArrowUpRight, BookOpen, ExternalLink, GitFork, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectItem } from '../types/portfolio';
import { fetchRepositoryMarkdown } from '../utils/github';
import { formatFullDate } from '../utils/sharing';
import { SafeMarkdown } from './SafeMarkdown';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const [readmeState, setReadmeState] = useState<{
    loading: boolean;
    content?: string;
    error?: string;
    loadedFor?: string;
  }>({ loading: false });

  useEffect(() => {
    if (!project) return;
    setReadmeState({ loading: false });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const handleLoadReadme = async () => {
    setReadmeState({ loading: true, loadedFor: project.fullName });
    const result = await fetchRepositoryMarkdown(
      project.fullName,
      'README.md',
      project.defaultBranch,
    );
    setReadmeState({
      loading: false,
      content: result.content,
      error: result.error,
      loadedFor: project.fullName,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl dark:border-white/12 dark:bg-[#11151E]">
        <div className="flex items-start justify-between gap-4 border-b border-black/8 p-6 dark:border-white/10">
          <div>
            <p className="text-xs font-medium text-[#2648D6] dark:text-[#7DA0FF]">
              {project.isFeatured ? 'Featured · ' : ''}
              {project.category.charAt(0).toUpperCase() + project.category.slice(1)}
              {project.language && (
                <>
                  <span className="mx-2 text-black/25 dark:text-white/25" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[#606060] dark:text-[#939CAD]">
                    {project.language}
                  </span>
                </>
              )}
              {project.licenseName && (
                <>
                  <span className="mx-2 text-black/25 dark:text-white/25" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-[#606060] dark:text-[#939CAD]">
                    {project.licenseName}
                  </span>
                </>
              )}
            </p>
            <h2
              id="project-modal-title"
              className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#090909] dark:text-[#F3F5F8]"
            >
              {project.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:text-[#F3F5F8] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <p className="text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
            {project.description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-black/8 py-4 text-xs text-[#606060] dark:border-white/10 dark:text-[#939CAD]">
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {project.stars} stars
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
              {project.forks} forks
            </span>
            <span className="font-mono tabular-nums">
              Updated {formatFullDate(project.pushedAt)}
            </span>
            {project.isArchived && <span className="font-medium text-amber-600 dark:text-amber-400">Archived</span>}
          </div>

          {project.topics.length > 0 && (
            <div className="mt-5">
              <p className="text-xs font-medium text-[#606060] dark:text-[#939CAD]">Topics</p>
              <p className="mt-1.5 text-sm text-[#4B525F] dark:text-[#C5CCD8]">
                {project.topics.join(' · ')}
              </p>
            </div>
          )}

          {/* Action links */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#090909] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
            >
              <span>Open Repository</span>
              <ExternalLink className="h-4 w-4" />
            </a>

            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#2648D6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
              >
                <span>Launch Live Demo</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}

            <button
              type="button"
              onClick={handleLoadReadme}
              disabled={readmeState.loading}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-black/12 bg-white px-4 py-2 text-sm font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] disabled:opacity-50 dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-white/10"
            >
              <BookOpen className="h-4 w-4" />
              <span>{readmeState.loading ? 'Loading README…' : 'Preview README'}</span>
            </button>
          </div>

          {(readmeState.content || readmeState.error) && (
            <div className="mt-6 border-t border-black/8 pt-5 dark:border-white/10">
              {readmeState.error ? (
                <p className="text-sm text-rose-600 dark:text-rose-400">{readmeState.error}</p>
              ) : (
                readmeState.content && <SafeMarkdown content={readmeState.content} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
