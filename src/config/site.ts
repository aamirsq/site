import type { SiteConfig } from '../types/portfolio';

/**
 * -----------------------------------------------------------------------------
 * SINGLE SOURCE OF TRUTH FOR EARENDEL
 * -----------------------------------------------------------------------------
 * Named after WHL0137-LS ("Earendel"), the farthest individual star ever
 * observed—28 billion light-years away.
 *
 * Edit the values below anytime to update your name, GitHub handle, repository
 * name, featured game, category overrides, or curated public documents.
 *
 * No API tokens or secrets belong in this file. Earendel reads public GitHub
 * data directly in the visitor's browser.
 */
export const siteConfig: SiteConfig = {
  // Brand / wordmark displayed in the top navigation bar, PWA manifest, and title
  siteTitle: 'Earendel',

  // Creator or studio name displayed in the hero and footer
  ownerName: 'Aamir Q. · Earendel Lab',

  // Display headline on the landing section
  heroHeadline: 'Games & Code, From Far Starlight',

  // Short introduction shown beneath the headline
  intro:
    'An independent showcase of playable web games, creative experiments, and developer tools built out of Earendel Lab. Every public repository pushed to GitHub syncs into the Runway, Board, and Orbit automatically.',

  // Public GitHub username (exact handle, no leading @)
  githubUsername: 'aamirsq',

  // Repository name hosting this portfolio site on GitHub Pages
  // Update this if you name your GitHub repo something different (e.g. 'aamirsq.github.io')
  websiteRepo: 'earendel-portfolio',

  // Default branch watched by .github/workflows/deploy.yml
  defaultBranch: 'main',

  // Optional custom domain (for example: 'earendel.widehorizonco.com').
  // Leave empty ('') to host at https://aamirsq.github.io/earendel-portfolio/
  customDomain: '',

  // Optional explicit final production URL (must be https:// and never localhost).
  // Leave empty ('') to compute automatically from customDomain or GitHub Pages.
  productionUrl: '',

  // Spotlighted repository featured at the center of the Runway and Orbit
  featuredRepo: 'Gamz',

  // Manual category overrides: map lowercase repo names to
  // 'games' | 'projects' | 'tools' | 'documents'.
  categoryOverrides: {
    gamz: 'games',
    'gamz-golf': 'games',
    'media-crawl-toolkit': 'tools',
    rea: 'tools',
    collectives: 'documents',
  },

  // Repositories to omit from the public catalog (exact repository names)
  hiddenRepos: [],

  // Link any additional public GitHub repositories (from any account or org)
  // directly into your catalog. You can also add them in-app via "Edit / Link".
  externalRepos: [
    // Example:
    // {
    //   fullRepo: 'mrdoob/three.js',
    //   category: 'tools',
    //   description: 'JavaScript 3D library used across web experiments.',
    //   demoUrl: 'https://threejs.org/',
    // },
  ],

  // Automatic classification keywords checked against topics, name, and description
  categoryKeywords: {
    games: [
      'game',
      'games',
      'gamedev',
      'gamz',
      'golf',
      'unity',
      'godot',
      'phaser',
      'pygame',
      'canvas-game',
      'webgl-game',
      'platformer',
      'roguelike',
      'puzzle',
      'arcade',
      'rpg',
      'shooter',
      'chess',
      'simulation',
      'interactive-fiction',
      'itch',
      'ludum-dare',
      'game-jam',
      'simulator',
      'gameplay',
    ],
    tools: [
      'tool',
      'tools',
      'toolkit',
      'cli',
      'utility',
      'utilities',
      'script',
      'scripts',
      'library',
      'lib',
      'plugin',
      'extension',
      'generator',
      'converter',
      'compiler',
      'linter',
      'formatter',
      'sdk',
      'boilerplate',
      'template',
      'workflow',
    ],
    documents: [
      'docs',
      'doc',
      'documentation',
      'notes',
      'notebook',
      'wiki',
      'handbook',
      'guide',
      'guides',
      'cheatsheet',
      'awesome',
      'spec',
      'specs',
      'rfc',
      'writing',
      'essays',
      'research',
      'book',
      'spreadsheets',
    ],
  },

  // Explicitly allowlisted public documents shown in the Documents section.
  // Only entries listed here are exposed as curated reading material.
  documents: [
    {
      id: 'gamz-readme',
      title: 'Gamz — Playable Hub Notes',
      repo: 'Gamz',
      path: 'README.md',
      branch: 'main',
      kind: 'README',
      summary: 'Overview, build notes, and live web release details for the Gamz arcade hub.',
    },
    {
      id: 'gamz-golf-readme',
      title: 'Gamz-Golf — Course & Mechanics',
      repo: 'Gamz-Golf',
      path: 'README.md',
      branch: 'main',
      kind: 'Design Note',
      summary: 'Gameplay overview and quick-start notes for the Gamz-Golf project.',
    },
  ],

  // Optional footer contact links. Empty values are hidden automatically.
  socialLinks: {
    email: 'aamir@widehorizonco.com',
    website: 'https://aamirsq.github.io/Gamz/',
    itch: '',
    x: '',
  },
};
