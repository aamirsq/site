import assert from 'node:assert/strict';
import test from 'node:test';
import { siteConfig } from '../config/site';
import type { RawGitHubRepo } from '../types/portfolio';
import {
  applyExternalOverrides,
  generateSiteConfigCode,
  mergeSiteConfig,
  parseGitHubRepoRef,
} from './catalogConfig';
import {
  classifyRepo,
  computeConstellationLayout,
  filterAndSortProjects,
  isConfiguredUsername,
  normalizeRepos,
} from './github';
import { parseMarkdownSafe } from './markdown';
import { stepRunwayIndex, toggleSavedId } from './review';
import {
  computeBasePath,
  resolveProductionUrl,
  sanitizeExternalUrl,
  validateQrTargetUrl,
} from './sharing';

function makeRepo(overrides: Partial<RawGitHubRepo> = {}): RawGitHubRepo {
  return {
    id: 1,
    name: 'sample-project',
    full_name: 'octocat/sample-project',
    description: 'A sample repository',
    html_url: 'https://github.com/octocat/sample-project',
    homepage: null,
    language: 'TypeScript',
    topics: [],
    stargazers_count: 5,
    forks_count: 1,
    fork: false,
    archived: false,
    private: false,
    has_pages: false,
    default_branch: 'main',
    pushed_at: '2026-12-01T12:00:00Z',
    updated_at: '2026-12-01T12:00:00Z',
    created_at: '2026-01-01T12:00:00Z',
    ...overrides,
  };
}

test('isConfiguredUsername rejects placeholders and invalid handles', () => {
  assert.equal(isConfiguredUsername('YOUR_GITHUB_USERNAME'), false);
  assert.equal(isConfiguredUsername('[YOUR_NAME]'), false);
  assert.equal(isConfiguredUsername(''), false);
  assert.equal(isConfiguredUsername('-bad-handle'), false);
  assert.equal(isConfiguredUsername('octocat'), true);
  assert.equal(isConfiguredUsername('mrdoob'), true);
});

test('classifyRepo honors overrides and prioritizes games keywords', () => {
  assert.equal(
    classifyRepo({ name: 'orbit-dodge', description: 'Tiny arcade puzzle', topics: ['game'] }, siteConfig),
    'games',
  );
  assert.equal(
    classifyRepo({ name: 'tile-packer', description: 'CLI utility for atlases', topics: ['cli'] }, siteConfig),
    'tools',
  );
  assert.equal(
    classifyRepo({ name: 'field-notes', description: 'Architecture writing', topics: ['docs'] }, siteConfig),
    'documents',
  );
  assert.equal(
    classifyRepo(
      { name: 'custom-repo', description: 'Unclassified app', topics: [] },
      { ...siteConfig, categoryOverrides: { 'custom-repo': 'games' } },
    ),
    'games',
  );
});

test('sanitizeExternalUrl rejects javascript and data schemes', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeExternalUrl('https://example.org/demo'), 'https://example.org/demo');
  assert.equal(sanitizeExternalUrl('demo.example.org'), 'https://demo.example.org/');
});

test('normalizeRepos excludes private repos and selects featured game first', () => {
  const repos = [
    makeRepo({ id: 1, name: 'secret', private: true, stargazers_count: 999 }),
    makeRepo({ id: 2, name: 'cli-helper', description: 'A CLI tool', topics: ['cli'], stargazers_count: 50 }),
    makeRepo({
      id: 3,
      name: 'solar-drift',
      description: 'Space puzzle game',
      topics: ['game'],
      has_pages: true,
      stargazers_count: 10,
    }),
  ];

  const items = normalizeRepos(repos, siteConfig);
  assert.equal(items.length, 2);
  assert.equal(items.some((r) => r.name === 'secret'), false);
  const featured = items.find((r) => r.isFeatured);
  assert.equal(featured?.name, 'solar-drift');
  assert.equal(featured?.demoUrl, 'https://octocat.github.io/solar-drift/');
});

test('filterAndSortProjects filters by category, language, topic, and query', () => {
  const items = normalizeRepos(
    [
      makeRepo({ id: 1, name: 'star-hop', topics: ['game', 'canvas'], language: 'TypeScript', stargazers_count: 4 }),
      makeRepo({ id: 2, name: 'svg-min', topics: ['tool', 'cli'], language: 'Rust', stargazers_count: 12 }),
    ],
    siteConfig,
  );

  assert.equal(
    filterAndSortProjects(items, { query: '', category: 'games', language: 'all', topic: 'all', sortBy: 'featured' }).length,
    1,
  );
  assert.equal(
    filterAndSortProjects(items, { query: 'svg', category: 'all', language: 'Rust', topic: 'cli', sortBy: 'stars' })[0].name,
    'svg-min',
  );
});

test('computeConstellationLayout places featured at center and games on inner ring', () => {
  const items = normalizeRepos(
    [
      makeRepo({ id: 1, name: 'lead-game', topics: ['game', 'webgl'], language: 'TypeScript' }),
      makeRepo({ id: 2, name: 'second-game', topics: ['game', 'webgl'], language: 'TypeScript' }),
      makeRepo({ id: 3, name: 'my-tool', topics: ['cli'], language: 'TypeScript' }),
    ],
    siteConfig,
  );

  const { nodes, edges } = computeConstellationLayout(items, 1000, 600);
  assert.equal(nodes.length, 3);
  const center = nodes.find((n) => n.project.isFeatured);
  assert.equal(center?.x, 500);
  assert.equal(center?.y, 300);
  assert.equal(center?.orbitRing, 0);
  const innerGame = nodes.find((n) => n.project.name === 'second-game');
  assert.equal(innerGame?.orbitRing, 1);
  assert.equal(edges.length >= 1, true);
  for (const node of nodes) {
    assert.equal(Number.isFinite(node.x), true);
    assert.equal(Number.isFinite(node.y), true);
  }

  const manyRepos = normalizeRepos(
    Array.from({ length: 30 }, (_, idx) =>
      makeRepo({
        id: idx + 10,
        name: `repo-${idx}`,
        topics: idx < 5 ? ['game'] : idx < 12 ? ['tool'] : ['web'],
      }),
    ),
    siteConfig,
  );
  const capped = computeConstellationLayout(manyRepos, 1040, 560);
  assert.equal(capped.nodes.length, 18);
});

test('validateQrTargetUrl and resolveProductionUrl reject localhost, preview hosts, and placeholders', () => {
  assert.equal(validateQrTargetUrl('http://localhost:3000').valid, false);
  assert.equal(validateQrTargetUrl('https://my-app-123.run.app').valid, false);
  assert.equal(validateQrTargetUrl('https://YOUR_GITHUB_USERNAME.github.io/YOUR_WEBSITE_REPO/').valid, false);
  assert.equal(validateQrTargetUrl('http://insecure.github.io/app/').valid, false);
  assert.equal(validateQrTargetUrl('https://octocat.github.io/orrery/').valid, true);

  assert.equal(
    resolveProductionUrl({
      githubUsername: 'YOUR_GITHUB_USERNAME',
      websiteRepo: 'YOUR_WEBSITE_REPO',
      customDomain: '',
      productionUrl: '',
    }).source,
    'pending',
  );
  assert.equal(resolveProductionUrl(siteConfig).source, 'github-pages');
  assert.equal(
    resolveProductionUrl({
      githubUsername: 'aamirsq',
      websiteRepo: 'earendel-portfolio',
      customDomain: '',
      productionUrl: '',
    }).url,
    'https://aamirsq.github.io/earendel-portfolio/',
  );
  assert.equal(
    computeBasePath({ githubUsername: 'octocat', websiteRepo: 'orrery', customDomain: '' }),
    '/orrery/',
  );
  assert.equal(
    computeBasePath({ githubUsername: 'octocat', websiteRepo: 'orrery', customDomain: 'orrery.studio' }),
    '/',
  );
});

test('parseMarkdownSafe produces structured blocks and strips javascript links', () => {
  const md = [
    '# Title',
    '',
    'Read [safe](https://github.com/octocat) and [bad](javascript:alert(1)).',
    '',
    '- One',
    '- Two',
  ].join('\n');

  const blocks = parseMarkdownSafe(md);
  assert.equal(blocks[0].kind, 'heading');
  assert.equal(blocks[1].kind, 'paragraph');
  if (blocks[1].kind === 'paragraph') {
    const links = blocks[1].tokens.filter((t) => t.kind === 'link');
    assert.equal(links.length, 1);
    assert.equal(links[0].href, 'https://github.com/octocat');
  }
  assert.equal(blocks[2].kind, 'list');
});

test('toggleSavedId and stepRunwayIndex behave cleanly', () => {
  assert.deepEqual(toggleSavedId([1, 2], 3), [1, 2, 3]);
  assert.deepEqual(toggleSavedId([1, 2, 3], 2), [1, 3]);
  assert.equal(stepRunwayIndex(0, -1, 5), 4);
  assert.equal(stepRunwayIndex(4, 1, 5), 0);
  assert.equal(stepRunwayIndex(2, 1, 0), 0);
});

test('parseGitHubRepoRef, mergeSiteConfig, and applyExternalOverrides work safely', () => {
  assert.equal(parseGitHubRepoRef('mrdoob/three.js'), 'mrdoob/three.js');
  assert.equal(
    parseGitHubRepoRef('https://github.com/phaserjs/phaser.git'),
    'phaserjs/phaser',
  );
  assert.equal(
    parseGitHubRepoRef('https://github.com/godotengine/godot/tree/master'),
    'godotengine/godot',
  );
  assert.equal(parseGitHubRepoRef('https://example.com/a/b'), null);
  assert.equal(parseGitHubRepoRef('just-a-name'), null);

  const merged = mergeSiteConfig(siteConfig, {
    siteTitle: 'FarStar',
    githubUsername: '@aamirsq',
    externalRepos: [
      {
        fullRepo: 'https://github.com/mrdoob/three.js',
        category: 'tools',
        description: '3D renderer',
        demoUrl: 'javascript:alert(1)',
      },
    ],
  });
  assert.equal(merged.siteTitle, 'FarStar');
  assert.equal(merged.githubUsername, 'aamirsq');
  assert.equal(merged.externalRepos.length, 1);
  assert.equal(merged.externalRepos[0].fullRepo, 'mrdoob/three.js');
  assert.equal(merged.externalRepos[0].demoUrl, undefined);

  const applied = applyExternalOverrides(
    [
      {
        fullName: 'mrdoob/three.js',
        name: 'three.js',
        description: 'Old',
        demoUrl: null,
        demoSource: null,
        category: 'projects',
      },
    ],
    merged.externalRepos,
  );
  assert.equal(applied[0].category, 'tools');
  assert.equal(applied[0].description, '3D renderer');

  const code = generateSiteConfigCode(merged);
  assert.match(code, /export const siteConfig: SiteConfig =/);
  assert.match(code, /"mrdoob\/three\.js"/);
});
