import { ArrowUpRight, ExternalLink, Star } from 'lucide-react';
import type { ProjectItem } from '../types/portfolio';
import { formatRelativeDate } from '../utils/sharing';

interface ProjectCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
  emphasized?: boolean;
}

const CATEGORY_TEXT: Record<ProjectItem['category'], string> = {
  games: 'Game',
  projects: 'Project',
  tools: 'Tool',
  documents: 'Document',
};

export function ProjectCard({ project, onSelect, emphasized = false }: ProjectCardProps) {
  const isGame = project.category === 'games';

  return (
    <article
      className={`group flex h-full flex-col justify-between rounded-2xl border bg-white p-6 shadow-[0_8px_24px_-18px_rgba(9,9,9,0.2)] transition-transform duration-200 hover:-translate-y-0.5 dark:bg-[#11151E] ${
        emphasized || isGame
          ? 'border-[#2648D6]/30 dark:border-[#4D73FF]/35'
          : 'border-black/8 dark:border-white/10'
      }`}
    >
      <div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#606060] dark:text-[#939CAD]">
          <span
            className={
              isGame
                ? 'font-medium text-[#2648D6] dark:text-[#7DA0FF]'
                : 'font-medium text-[#4B525F] dark:text-[#C5CCD8]'
            }
          >
            {project.isFeatured
              ? `Featured ${CATEGORY_TEXT[project.category]}`
              : CATEGORY_TEXT[project.category]}
          </span>
          {project.language && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{project.language}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatRelativeDate(project.pushedAt)}</span>
        </p>

        <h3 className="mt-2.5 font-display text-lg font-semibold tracking-tight text-[#090909] dark:text-[#F3F5F8]">
          <button
            type="button"
            onClick={() => onSelect(project)}
            className="text-left transition-colors hover:text-[#2648D6] dark:hover:text-[#7DA0FF]"
          >
            {project.name}
          </button>
        </h3>

        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
          {project.description}
        </p>

        {project.topics.length > 0 && (
          <p className="mt-4 line-clamp-1 text-xs text-[#606060] dark:text-[#939CAD]">
            {project.topics.slice(0, 4).join(' · ')}
          </p>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between gap-4 border-t border-black/8 pt-4 dark:border-white/8">
        <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#606060] dark:text-[#939CAD]">
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          {project.stars}
        </span>

        <div className="flex items-center gap-4 text-xs font-medium">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap text-[#090909] transition-colors hover:text-[#2648D6] dark:text-[#DCE6FF] dark:hover:text-white"
          >
            <span>GitHub</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap text-[#2648D6] transition-colors hover:opacity-80 dark:text-[#7DA0FF]"
            >
              <span>Live Demo</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProjectListRow({ project, onSelect }: ProjectCardProps) {
  const isGame = project.category === 'games';

  return (
    <tr className="border-b border-black/8 transition-colors hover:bg-[#EDF1F6]/60 dark:border-white/8 dark:hover:bg-white/[0.03]">
      <td className="py-4 pr-4">
        <button
          type="button"
          onClick={() => onSelect(project)}
          className="text-left font-display text-sm font-semibold text-[#090909] transition-colors hover:text-[#2648D6] dark:text-[#F3F5F8] dark:hover:text-[#7DA0FF]"
        >
          {project.name}
        </button>
        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-[#606060] dark:text-[#939CAD]">
          {project.description}
        </p>
      </td>
      <td className="hidden py-4 pr-4 text-xs sm:table-cell">
        <span
          className={
            isGame
              ? 'font-medium text-[#2648D6] dark:text-[#7DA0FF]'
              : 'text-[#4B525F] dark:text-[#C5CCD8]'
          }
        >
          {CATEGORY_TEXT[project.category]}
        </span>
      </td>
      <td className="hidden py-4 pr-4 font-mono text-xs text-[#606060] md:table-cell dark:text-[#939CAD]">
        {project.language ?? '—'}
      </td>
      <td className="hidden py-4 pr-4 text-right font-mono text-xs tabular-nums text-[#606060] lg:table-cell dark:text-[#939CAD]">
        {project.stars}
      </td>
      <td className="hidden py-4 pr-4 font-mono text-xs tabular-nums text-[#606060] lg:table-cell dark:text-[#939CAD]">
        {formatRelativeDate(project.pushedAt)}
      </td>
      <td className="py-4 text-right">
        <div className="inline-flex items-center gap-3 text-xs font-medium">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap text-[#090909] hover:text-[#2648D6] dark:text-[#DCE6FF] dark:hover:text-white"
          >
            GitHub
          </a>
          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap text-[#2648D6] hover:opacity-80 dark:text-[#7DA0FF]"
            >
              Demo
            </a>
          )}
        </div>
      </td>
    </tr>
  );
}
