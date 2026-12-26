import { ArrowUpRight, ExternalLink, Star } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../types/portfolio';
import { formatRelativeDate } from '../utils/sharing';

interface BoardViewProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

const COLUMNS: Array<{
  id: ProjectCategory;
  title: string;
  subtitle: string;
}> = [
  { id: 'games', title: 'Games', subtitle: 'Interactive worlds & playable builds' },
  { id: 'projects', title: 'Projects', subtitle: 'Apps, graphics & experiments' },
  { id: 'tools', title: 'Tools', subtitle: 'Libraries, CLIs & utilities' },
];

export function BoardView({ projects, onSelectProject }: BoardViewProps) {
  return (
    <div
      className="grid gap-6 lg:grid-cols-3"
      data-testid="taskly-board-view"
    >
      {COLUMNS.map((col) => {
        const allItems = projects.filter((p) => p.category === col.id);
        const items = allItems.slice(0, 8);
        return (
          <div
            key={col.id}
            className="flex flex-col rounded-2xl border border-black/8 bg-[#EDF1F6]/70 p-4 dark:border-white/10 dark:bg-[#0D1018]"
          >
            <div className="mb-4 flex items-baseline justify-between px-1">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#090909] dark:text-[#F3F5F8]">
                  {col.title}
                </h3>
                <p className="text-xs text-[#606060] dark:text-[#939CAD]">{col.subtitle}</p>
              </div>
              <span className="whitespace-nowrap font-mono text-xs tabular-nums text-[#606060] dark:text-[#939CAD]">
                {allItems.length > items.length
                  ? `${items.length} / ${allItems.length}`
                  : allItems.length}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-black/8 bg-white p-4 shadow-[0_6px_18px_-14px_rgba(9,9,9,0.25)] transition-transform duration-150 hover:-translate-y-0.5 dark:border-white/10 dark:bg-[#141925]"
                >
                  <p className="flex items-center gap-2 text-[11px] text-[#606060] dark:text-[#939CAD]">
                    {item.language && <span className="font-mono">{item.language}</span>}
                    {item.language && <span aria-hidden="true">·</span>}
                    <span className="font-mono tabular-nums">
                      {formatRelativeDate(item.pushedAt)}
                    </span>
                  </p>

                  <h4 className="mt-1.5 font-display text-sm font-semibold text-[#090909] dark:text-[#F3F5F8]">
                    <button
                      type="button"
                      onClick={() => onSelectProject(item)}
                      className="text-left hover:text-[#2648D6] dark:hover:text-[#7DA0FF]"
                    >
                      {item.name}
                    </button>
                  </h4>

                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
                    {item.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-black/6 pt-2.5 text-[11px] dark:border-white/8">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#606060] dark:text-[#939CAD]">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      {item.stars}
                    </span>
                    <div className="flex items-center gap-3 font-medium">
                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#090909] hover:text-[#2648D6] dark:text-[#DCE6FF]"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {item.demoUrl && (
                        <a
                          href={item.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#2648D6] dark:text-[#7DA0FF]"
                        >
                          <span>Demo</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}

              {items.length === 0 && (
                <p className="rounded-xl border border-dashed border-black/12 px-4 py-8 text-center text-xs text-[#606060] dark:border-white/12 dark:text-[#939CAD]">
                  No repositories in {col.title.toLowerCase()} yet.
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
