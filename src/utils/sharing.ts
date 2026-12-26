import type { ResolvedProductionUrl, SiteConfig } from '../types/portfolio';

const PLACEHOLDER_PATTERNS = [
  /YOUR_GITHUB_USERNAME/i,
  /YOUR_WEBSITE_REPO/i,
  /YOUR_DOMAIN/i,
  /\[YOUR[\s_-]/i,
  /example\.com$/i,
  /placeholder/i,
  /<[^>]+>/,
];

const LOCAL_OR_PREVIEW_HOSTS = [
  /^localhost$/i,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.run\.app$/i,
  /\.web\.app$/i,
  /\.preview\./i,
  /stackblitz\.io$/i,
  /codesandbox\.io$/i,
  /gitpod\.io$/i,
];

export function isPlaceholderValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : trimmed.includes('.') && !trimmed.includes(' ') && !trimmed.includes(':')
        ? `https://${trimmed}`
        : trimmed;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface QrValidationResult {
  valid: boolean;
  normalized?: string;
  reason?: string;
}

export function validateQrTargetUrl(raw: string): QrValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      reason: 'No production URL is configured yet.',
    };
  }

  if (PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return {
      valid: false,
      reason: 'Replace placeholder values in src/config/site.ts with your real GitHub username and repository name.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      reason: 'Production URL must be a complete address starting with https://.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      reason: 'Only http:// or https:// web addresses can be encoded as a QR code.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (LOCAL_OR_PREVIEW_HOSTS.some((pattern) => pattern.test(host))) {
    return {
      valid: false,
      reason: 'Localhost and preview URLs are blocked from the production QR code.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: 'Use an https:// URL so visitors can open the published site securely on mobile.',
    };
  }

  return {
    valid: true,
    normalized: parsed.toString(),
  };
}

export function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();
}

export function resolveProductionUrl(
  config: Pick<SiteConfig, 'githubUsername' | 'websiteRepo' | 'customDomain' | 'productionUrl'>,
): ResolvedProductionUrl {
  const expectedExample =
    !isPlaceholderValue(config.githubUsername) && !isPlaceholderValue(config.websiteRepo)
      ? `https://${config.githubUsername}.github.io/${config.websiteRepo}/`
      : 'https://<your-username>.github.io/<your-repo>/';

  if (config.productionUrl.trim()) {
    const check = validateQrTargetUrl(config.productionUrl);
    if (check.valid && check.normalized) {
      return {
        url: check.normalized,
        source: 'explicit',
        expectedExample,
      };
    }
    return {
      url: null,
      source: 'pending',
      reason: check.reason,
      expectedExample,
    };
  }

  const domain = normalizeDomain(config.customDomain);
  if (domain) {
    const candidate = `https://${domain}/`;
    const check = validateQrTargetUrl(candidate);
    if (check.valid && check.normalized) {
      return {
        url: check.normalized,
        source: 'custom-domain',
        expectedExample: candidate,
      };
    }
    return {
      url: null,
      source: 'pending',
      reason: check.reason,
      expectedExample: candidate,
    };
  }

  if (!isPlaceholderValue(config.githubUsername) && !isPlaceholderValue(config.websiteRepo)) {
    const isUserPagesRepo =
      config.websiteRepo.toLowerCase() === `${config.githubUsername.toLowerCase()}.github.io`;
    const candidate = isUserPagesRepo
      ? `https://${config.githubUsername}.github.io/`
      : `https://${config.githubUsername}.github.io/${config.websiteRepo}/`;
    const check = validateQrTargetUrl(candidate);
    if (check.valid && check.normalized) {
      return {
        url: check.normalized,
        source: 'github-pages',
        expectedExample: candidate,
      };
    }
  }

  return {
    url: null,
    source: 'pending',
    reason:
      'Set githubUsername and websiteRepo (or customDomain) in src/config/site.ts to unlock the production QR code.',
    expectedExample,
  };
}

export function computeBasePath(
  config: Pick<SiteConfig, 'githubUsername' | 'websiteRepo' | 'customDomain'>,
): string {
  const domain = normalizeDomain(config.customDomain);
  if (domain && !isPlaceholderValue(domain)) {
    return '/';
  }
  if (!isPlaceholderValue(config.githubUsername) && !isPlaceholderValue(config.websiteRepo)) {
    const isUserPagesRepo =
      config.websiteRepo.toLowerCase() === `${config.githubUsername.toLowerCase()}.github.io`;
    return isUserPagesRepo ? '/' : `/${config.websiteRepo.replace(/^\/|\/$/g, '')}/`;
  }
  return './';
}

export function formatRelativeDate(isoDate: string, now: Date = new Date()): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unknown date';
  }

  const diffMs = now.getTime() - parsed.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months}mo ago`;
  }
  const years = Math.floor(diffDays / 365);
  return `${years}y ago`;
}

export function formatFullDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unknown date';
  }
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
