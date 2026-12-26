import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, ExternalLink, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import docsArtwork from '../assets/images/docs_monograph_art_1798104678623.jpg';
import gamesArtwork from '../assets/images/games_spotlight_art_1798104678841.jpg';
import heroArtwork from '../assets/images/hero_constellation_art_1798104678111.jpg';
import toolsArtwork from '../assets/images/tools_archive_art_1798104679415.jpg';
import type { ProjectCategory, ProjectItem } from '../types/portfolio';
import { stepRunwayIndex } from '../utils/review';
import { formatRelativeDate } from '../utils/sharing';

interface RunwayStageProps {
  projects: ProjectItem[];
  savedIds: number[];
  onToggleSave: (id: number) => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenReviewList: () => void;
}

const ARTWORK_BY_CATEGORY: Record<ProjectCategory, string> = {
  games: gamesArtwork,
  projects: heroArtwork,
  tools: toolsArtwork,
  documents: docsArtwork,
};

const CATEGORY_NAME: Record<ProjectCategory, string> = {
  games: 'Game',
  projects: 'Project',
  tools: 'Tool',
  documents: 'Document',
};

export function RunwayStage({
  projects,
  savedIds,
  onToggleSave,
  onSelectProject,
  onOpenReviewList,
}: RunwayStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedCats, setFailedCats] = useState<Record<string, boolean>>({});

  // Keep active index bounded whenever filters change the visible list
  useEffect(() => {
    if (activeIndex >= projects.length) {
      setActiveIndex(0);
    }
  }, [projects.length, activeIndex]);

  if (projects.length === 0) return null;

  const safeIndex = Math.min(activeIndex, projects.length - 1);
  const active = projects[safeIndex];
  const isSaved = savedIds.includes(active.id);

  // Build perspective queue offsets relative to the active look: -1, 0, +1, +2
  const visibleOffsets = projects.length >= 4
    ? [-1, 0, 1, 2]
    : projects.length === 3
      ? [-1, 0, 1]
      : projects.length === 2
        ? [0, 1]
        : [0];

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => stepRunwayIndex(prev, delta, projects.length));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      handleStep(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      handleStep(-1);
    }
  };

  return (
    <div
      className="grid overflow-hidden rounded-3xl border border-black/8 bg-white shadow-[0_24px_60px_-28px_rgba(9,9,9,0.14)] lg:grid-cols-12 dark:border-white/10 dark:bg-[#11151E] dark:shadow-[0_28px_70px_-30px_rgba(0,0,0,0.65)]"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Project Runway showcase — use left and right arrow keys to browse looks"
      data-testid="runway-stage"
    >
      {/* Left/Center: Perspective Runway Line (Marc Jacobs inspired) */}
      <div className="runway-floor relative flex min-h-[420px] flex-col justify-between p-6 sm:p-8 lg:col-span-8 lg:min-h-[500px] lg:border-r lg:border-black/8 dark:lg:border-white/10">
        {/* Quiet Runway top meta bar */}
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[#606060] dark:text-[#939CAD]">
            <span className="font-mono tabular-nums text-[#090909] dark:text-[#F3F5F8]">
              {String(safeIndex + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
            </span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>Interactive Runway</span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous project on runway"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/12 bg-white text-[#090909] transition-colors hover:border-[#2648D6] hover:text-[#2648D6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:border-[#4D73FF] dark:hover:text-[#7DA0FF]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next project on runway"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/12 bg-white text-[#090909] transition-colors hover:border-[#2648D6] hover:text-[#2648D6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:border-[#4D73FF] dark:hover:text-[#7DA0FF]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Perspective-scaled horizontal cards */}
        <div className="relative my-6 flex flex-1 items-center justify-center overflow-hidden">
          <div className="relative flex h-[320px] w-full items-center justify-center sm:h-[360px]">
            {visibleOffsets.map((offset) => {
              const idx = stepRunwayIndex(safeIndex, offset, projects.length);
              const item = projects[idx];
              const isFront = offset === 0;
              const imgSrc = ARTWORK_BY_CATEGORY[item.category];
              const hasFailed = failedCats[item.category];

              // Perspective depth math: front card sharp & tall; receding cards stepped back smoothly
              const translateX =
                offset === 0 ? '0%' : offset === -1 ? '-66%' : offset === 1 ? '66%' : '108%';
              const scale =
                offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.78 : 0.62;
              const opacity =
                offset === 0 ? 1 : Math.abs(offset) === 1 ? 0.68 : 0.36;
              const zIndex = offset === 0 ? 30 : Math.abs(offset) === 1 ? 20 : 10;

              return (
                <button
                  key={`${item.id}-${offset}`}
                  type="button"
                  onClick={() => {
                    if (isFront) {
                      onSelectProject(item);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={
                    isFront
                      ? `${item.name} — active runway look, click to open details`
                      : `Bring ${item.name} to center of runway`
                  }
                  style={{
                    transform: `translateX(${translateX}) scale(${scale})`,
                    opacity,
                    zIndex,
                  }}
                  className={`group absolute flex h-[296px] w-[240px] flex-col justify-between overflow-hidden rounded-2xl border bg-[#0B0E14] text-left transition-all duration-300 ease-out sm:h-[340px] sm:w-[290px] ${
                    isFront
                      ? 'border-[#2648D6]/50 shadow-[0_26px_54px_-20px_rgba(9,9,9,0.45)] dark:border-[#4D73FF]/55'
                      : 'border-white/10 hover:opacity-90'
                  }`}
                >
                  {!hasFailed ? (
                    <img
                      src={imgSrc}
                      alt={`${item.name} visual atmosphere`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCats((prev) => ({ ...prev, [item.category]: true }))
                      }
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#12192A] via-[#0D111A] to-[#1D2842]" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/55" />

                  <div className="relative flex items-center justify-between p-4 text-[11px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    <span>{CATEGORY_NAME[item.category]}</span>
                    <span className="font-mono tabular-nums text-white/95">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="relative p-5 text-white">
                    {isFront && (
                      <>
                        {item.language && (
                          <p className="font-mono text-[11px] text-[#B7C6E2]">{item.language}</p>
                        )}
                        <h3 className="mt-1 line-clamp-2 font-serif text-2xl font-medium italic leading-tight tracking-tight">
                          {item.name}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/80">
                          {item.description}
                        </p>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quiet runway thumbnail dot bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {projects.slice(0, 12).map((item, idx) => {
            const isCurrent = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Jump to ${item.name}`}
                className={`h-1.5 rounded-full transition-all ${
                  isCurrent
                    ? 'w-7 bg-[#2648D6] dark:bg-[#4D73FF]'
                    : 'w-2 bg-black/15 hover:bg-black/35 dark:bg-white/20 dark:hover:bg-white/40'
                }`}
              />
            );
          })}
          {projects.length > 12 && (
            <span className="ml-1 font-mono text-[11px] text-[#606060] dark:text-[#939CAD]">
              +{projects.length - 12}
            </span>
          )}
        </div>
      </div>

      {/* Right-hand dynamic breakdown rail (inspired by Marc Jacobs look-piece sidebar) */}
      <aside className="flex flex-col justify-between bg-[#F9FAFC] p-6 sm:p-8 lg:col-span-4 dark:bg-[#0D1018]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#2648D6] dark:text-[#7DA0FF]">
              {active.isFeatured ? 'Featured Look' : 'Selected Look'}
              <span className="mx-2 text-black/25 dark:text-white/25" aria-hidden="true">
                ·
              </span>
              <span className="text-[#606060] dark:text-[#939CAD]">
                {CATEGORY_NAME[active.category]}
              </span>
            </p>

            <button
              type="button"
              onClick={onOpenReviewList}
              className="whitespace-nowrap text-xs font-medium text-[#4B525F] underline-offset-2 hover:text-[#090909] hover:underline dark:text-[#C5CCD8] dark:hover:text-white"
            >
              Review List ({savedIds.length})
            </button>
          </div>

          <h3 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#090909] dark:text-[#F3F5F8]">
            {active.name}
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
            {active.description}
          </p>

          {/* Clean editorial specs list */}
          <dl className="mt-6 divide-y divide-black/8 border-y border-black/8 text-xs dark:divide-white/10 dark:border-white/10">
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#606060] dark:text-[#939CAD]">Language</dt>
              <dd className="font-mono font-medium text-[#090909] dark:text-[#F3F5F8]">
                {active.language ?? '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#606060] dark:text-[#939CAD]">Stars</dt>
              <dd className="inline-flex items-center gap-1 font-mono font-medium tabular-nums text-[#090909] dark:text-[#F3F5F8]">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                {active.stars}
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-[#606060] dark:text-[#939CAD]">Updated</dt>
              <dd className="font-mono tabular-nums text-[#090909] dark:text-[#F3F5F8]">
                {formatRelativeDate(active.pushedAt)}
              </dd>
            </div>
            {active.topics.length > 0 && (
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="shrink-0 text-[#606060] dark:text-[#939CAD]">Topics</dt>
                <dd className="text-right text-[#4B525F] dark:text-[#C5CCD8]">
                  {active.topics.slice(0, 4).join(' · ')}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(active.id)}
              aria-pressed={isSaved}
              className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
                isSaved
                  ? 'border-[#2648D6] bg-[#2648D6]/10 text-[#2648D6] dark:border-[#4D73FF] dark:bg-[#4D73FF]/15 dark:text-[#9DB6FF]'
                  : 'border-black/12 bg-white text-[#090909] hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-[#1E2433]'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save Look'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectProject(active)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#090909] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
            >
              <span>Inspect</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={active.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white px-3 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-[#1E2433]"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {active.demoUrl && (
              <a
                href={active.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2648D6] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:text-white dark:hover:bg-[#6485FF]"
              >
                <span>Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
