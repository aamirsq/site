import { ArrowUpRight, ExternalLink, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import type { ProjectItem } from '../types/portfolio';

interface ReviewListDrawerProps {
  open: boolean;
  savedProjects: ProjectItem[];
  onClose: () => void;
  onRemove: (id: number) => void;
  onClearAll: () => void;
  onInspect: (project: ProjectItem) => void;
}

export function ReviewListDrawer({
  open,
  savedProjects,
  onClose,
  onRemove,
  onClearAll,
  onInspect,
}: ReviewListDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-list-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-black/10 bg-white shadow-2xl dark:border-white/12 dark:bg-[#11151E]">
        <div className="flex items-center justify-between border-b border-black/8 px-6 py-5 dark:border-white/10">
          <div>
            <h2
              id="review-list-title"
              className="font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]"
            >
              Review List
            </h2>
            <p className="text-xs text-[#606060] dark:text-[#939CAD]">
              {savedProjects.length} saved locally in your browser
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review list"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 text-[#090909] hover:bg-[#EDF1F6] dark:border-white/15 dark:text-[#F3F5F8] dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {savedProjects.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-xl italic text-[#090909] dark:text-[#F3F5F8]">
                No saved looks yet
              </p>
              <p className="mt-2 text-sm text-[#606060] dark:text-[#939CAD]">
                Use <span className="font-medium text-[#090909] dark:text-white">Save Look</span> on
                the runway to bookmark games and projects for quick review.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-black/8 dark:divide-white/10">
              {savedProjects.map((item) => (
                <li key={item.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#606060] dark:text-[#939CAD]">
                        <span className="capitalize">{item.category}</span>
                        {item.language && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono">{item.language}</span>
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspect(item);
                        }}
                        className="mt-1 text-left font-display text-base font-semibold text-[#090909] hover:text-[#2648D6] dark:text-[#F3F5F8] dark:hover:text-[#7DA0FF]"
                      >
                        {item.name}
                      </button>
                      <p className="mt-1 line-clamp-2 text-xs text-[#4B525F] dark:text-[#C5CCD8]">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      aria-label={`Remove ${item.name} from review list`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#606060] hover:bg-rose-500/10 hover:text-rose-600 dark:text-[#939CAD] dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs font-medium">
                    <a
                      href={item.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#090909] hover:text-[#2648D6] dark:text-[#DCE6FF]"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {item.demoUrl && (
                      <a
                        href={item.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#2648D6] hover:opacity-80 dark:text-[#7DA0FF]"
                      >
                        <span>Live Demo</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {savedProjects.length > 0 && (
          <div className="border-t border-black/8 px-6 py-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full rounded-xl border border-black/12 py-2.5 text-xs font-medium text-[#4B525F] hover:bg-[#EDF1F6] dark:border-white/15 dark:text-[#C5CCD8] dark:hover:bg-white/5"
            >
              Clear review list
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
