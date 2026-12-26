import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  siteTitle: string;
  githubProfileUrl: string;
}

const NAV_LINKS = [
  { href: '#runway', label: 'Runway' },
  { href: '#games', label: 'Games' },
  { href: '#catalog', label: 'Catalog' },
  { href: '#documents', label: 'Documents' },
  { href: '#share', label: 'Share' },
];

export function Header({ siteTitle, githubProfileUrl }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 pt-3 px-4 sm:px-6">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 rounded-full border border-black/8 bg-white/88 px-6 shadow-[0_8px_30px_-18px_rgba(9,9,9,0.2)] backdrop-blur-md dark:border-white/10 dark:bg-[#11151E]/88">
        {/* Zone 1: Single-element brand link */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 font-display text-base font-semibold tracking-tight text-[#090909] whitespace-nowrap shrink-0 dark:text-[#F3F5F8]"
        >
          <img
            src="./icon.svg"
            alt=""
            className="h-6 w-6 rounded-md"
            aria-hidden="true"
          />
          <span>{siteTitle}</span>
        </a>

        {/* Zone 2: 5 concise single-line centered navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-[#4B525F] dark:text-[#C5CCD8]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#2648D6] dark:hover:text-[#7DA0FF]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 crisp dark primary action (Taskly header style) */}
        <div className="hidden md:flex items-center shrink-0">
          <a
            href={githubProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap shrink-0 rounded-full bg-[#090909] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
          >
            GitHub Profile
          </a>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-[#090909] transition-colors hover:bg-[#EDF1F6] md:hidden dark:border-white/15 dark:text-[#F3F5F8] dark:hover:bg-white/10"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mx-auto mt-2 max-w-6xl rounded-2xl border border-black/10 bg-white p-4 shadow-xl md:hidden dark:border-white/12 dark:bg-[#11151E]"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-[#090909] hover:bg-[#EDF1F6] hover:text-[#2648D6] dark:text-[#F3F5F8] dark:hover:bg-white/5 dark:hover:text-[#7DA0FF]"
              >
                {link.label}
              </a>
            ))}
            <a
              href={githubProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-[#090909] px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-[#090909]"
            >
              GitHub Profile
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
