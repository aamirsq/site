import { ArrowUpRight, Moon, RefreshCw, Sun } from 'lucide-react';
import { useState } from 'react';
import type { ProjectItem } from '../types/portfolio';
import { isConfiguredUsername } from '../utils/github';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroProps {
  ownerName: string;
  heroHeadline: string;
  intro: string;
  activeUsername: string;
  configuredUsername: string;
  githubProfileUrl: string;
  featuredProject: ProjectItem | null;
  totalCount: number;
  gamesCount: number;
  toolsCount: number;
  theme: 'dark' | 'light';
  isLoading: boolean;
  onToggleTheme: () => void;
  onInspectFeatured: (project: ProjectItem) => void;
  onLoadUsername: (username: string) => void;
  onRefresh: () => void;
}

export function Hero({
  ownerName,
  heroHeadline,
  intro,
  activeUsername,
  configuredUsername,
  githubProfileUrl,
  featuredProject,
  totalCount,
  gamesCount,
  toolsCount,
  theme,
  isLoading,
  onToggleTheme,
  onInspectFeatured,
  onLoadUsername,
  onRefresh,
}: HeroProps) {
  const [usernameInput, setUsernameInput] = useState(
    isConfiguredUsername(activeUsername) ? activeUsername : '',
  );

  const hasLiveUser = isConfiguredUsername(activeUsername);
  const isUsingOverride = hasLiveUser && activeUsername !== configuredUsername;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = usernameInput.trim().replace(/^@/, '');
    if (cleaned) {
      onLoadUsername(cleaned);
    }
  };

  return (
    <section id="top" className="hero-sky-wash pb-12 pt-14 lg:pb-16 lg:pt-20">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        {/* Taskly-inspired centered editorial hero with Playfair italic accent */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-medium text-[#4B525F] dark:text-[#C5CCD8]">
            {ownerName}
            {hasLiveUser && (
              <>
                <span className="mx-2 text-black/25 dark:text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-xs text-[#2648D6] dark:text-[#7DA0FF]">
                  @{activeUsername}
                </span>
              </>
            )}
          </p>

          <h1 className="hero-headline mt-4 font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
            {(() => {
              const commaIndex = heroHeadline.indexOf(',');
              if (commaIndex === -1) return heroHeadline;
              const lead = heroHeadline.slice(0, commaIndex + 1);
              const accent = heroHeadline.slice(commaIndex + 1).trim();
              return (
                <>
                  {lead}{' '}
                  <span className="font-editorial font-normal text-[#090909] dark:text-[#F3F5F8]">
                    {accent}
                  </span>
                </>
              );
            })()}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
            {intro}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {featuredProject ? (
              <button
                type="button"
                onClick={() => onInspectFeatured(featuredProject)}
                className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[#2648D6] px-6 py-2.5 text-sm font-medium text-white shadow-[0_12px_28px_-10px_rgba(38,72,214,0.65)] transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
              >
                <span>Explore {featuredProject.name}</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            ) : (
              <a
                href="#runway"
                className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[#2648D6] px-6 py-2.5 text-sm font-medium text-white shadow-[0_12px_28px_-10px_rgba(38,72,214,0.65)] transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
              >
                <span>Open Runway</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}

            <a
              href={githubProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/12 bg-white px-6 py-2.5 text-sm font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:bg-[#11151E] dark:text-[#F3F5F8] dark:hover:bg-[#1A202D]"
            >
              <span>View GitHub</span>
            </a>
          </div>
        </div>

        {/* Clean workspace utility bar (stats + live GitHub preview + theme switcher) */}
        <div className="mx-auto mt-12 flex max-w-4xl flex-col gap-4 rounded-2xl border border-black/8 bg-white/85 p-4 shadow-[0_14px_40px_-24px_rgba(9,9,9,0.18)] backdrop-blur-sm md:flex-row md:items-center md:justify-between md:px-6 dark:border-white/10 dark:bg-[#11151E]/90">
          <div className="flex items-center justify-around gap-6 md:justify-start">
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#090909] dark:text-[#F3F5F8]">
                {hasLiveUser ? totalCount : '—'}
              </p>
              <p className="text-[11px] text-[#606060] dark:text-[#939CAD]">Public Repos</p>
            </div>
            <div className="h-7 w-px bg-black/8 dark:bg-white/10" aria-hidden="true" />
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#2648D6] dark:text-[#7DA0FF]">
                {hasLiveUser ? gamesCount : '—'}
              </p>
              <p className="text-[11px] text-[#606060] dark:text-[#939CAD]">Games</p>
            </div>
            <div className="h-7 w-px bg-black/8 dark:bg-white/10" aria-hidden="true" />
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#090909] dark:text-[#F3F5F8]">
                {hasLiveUser ? toolsCount : '—'}
              </p>
              <p className="text-[11px] text-[#606060] dark:text-[#939CAD]">Tools</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="github-user-loader" className="sr-only">
                Preview public GitHub username
              </label>
              <input
                id="github-user-loader"
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="GitHub user (e.g. mrdoob)"
                className="min-h-9 w-full rounded-xl border border-black/10 bg-[#F3F5F8] px-3 py-1.5 font-mono text-xs text-[#090909] placeholder:text-[#606060]/70 sm:w-56 dark:border-white/12 dark:bg-[#090B10] dark:text-[#F3F5F8] dark:placeholder:text-[#939CAD]/70"
              />
              <button
                type="submit"
                className="inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#090909] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
              >
                Load
              </button>
            </form>

            <div className="flex items-center gap-2">
              <PWAInstallButton compact />

              {hasLiveUser && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isLoading}
                  aria-label="Refresh GitHub repositories"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-black/10 bg-white text-[#090909] transition-colors hover:bg-[#EDF1F6] disabled:opacity-50 dark:border-white/12 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-[#1E2433]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/12 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-[#1E2433]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    <span>Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>Dark</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {isUsingOverride && (
          <p className="mt-3 text-center text-xs text-[#606060] dark:text-[#939CAD]">
            Previewing live public repositories for{' '}
            <span className="font-mono text-[#090909] dark:text-[#F3F5F8]">@{activeUsername}</span>.
            Set <code className="font-mono">githubUsername</code> in{' '}
            <code className="font-mono">src/config/site.ts</code> to make it permanent.
          </p>
        )}
      </div>
    </section>
  );
}
