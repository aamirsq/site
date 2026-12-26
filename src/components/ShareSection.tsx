import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import type { ResolvedProductionUrl } from '../types/portfolio';
import { validateQrTargetUrl } from '../utils/sharing';
import { PWAInstallButton } from './PWAInstallButton';

interface ShareSectionProps {
  siteTitle: string;
  resolved: ResolvedProductionUrl;
}

export function ShareSection({ siteTitle, resolved }: ShareSectionProps) {
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [qrPngDataUrl, setQrPngDataUrl] = useState<string | null>(null);
  const [qrSvgMarkup, setQrSvgMarkup] = useState<string | null>(null);

  // Only ever encode a validated HTTPS production URL (never localhost or preview hosts)
  const activeQrUrl = resolved.url ?? previewUrl;
  const isPreviewOnly = !resolved.url && Boolean(previewUrl);

  useEffect(() => {
    let cancelled = false;

    if (!activeQrUrl) {
      setQrPngDataUrl(null);
      setQrSvgMarkup(null);
      return;
    }

    Promise.all([
      QRCode.toDataURL(activeQrUrl, {
        width: 512,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#07090D',
          light: '#FFFFFF',
        },
      }),
      QRCode.toString(activeQrUrl, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#07090D',
          light: '#FFFFFF',
        },
      }),
    ])
      .then(([png, svg]) => {
        if (!cancelled) {
          setQrPngDataUrl(png);
          setQrSvgMarkup(svg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrPngDataUrl(null);
          setQrSvgMarkup(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeQrUrl]);

  const copyUrl = async (urlToCopy: string) => {
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setShareFeedback('Link copied to clipboard.');
      window.setTimeout(() => {
        setCopied(false);
        setShareFeedback(null);
      }, 2400);
    } catch {
      setShareFeedback('Could not copy automatically. Select and copy the URL text directly.');
    }
  };

  const handleNativeShare = async () => {
    if (!activeQrUrl) return;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: siteTitle,
          text: `Explore ${siteTitle} — public GitHub games, projects, and tools.`,
          url: activeQrUrl,
        });
        setShareFeedback('Share dialog opened.');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        await copyUrl(activeQrUrl);
      }
    } else {
      await copyUrl(activeQrUrl);
    }
  };

  const handleDownloadPng = () => {
    if (!qrPngDataUrl) return;
    const link = document.createElement('a');
    link.href = qrPngDataUrl;
    link.download = `${siteTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.png`;
    link.click();
  };

  const handleDownloadSvg = () => {
    if (!qrSvgMarkup) return;
    const blob = new Blob([qrSvgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${siteTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-qr.svg`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleTestUrl = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateQrTargetUrl(previewInput);
    if (!check.valid || !check.normalized) {
      setPreviewError(check.reason ?? 'Enter a valid public https:// URL.');
      setPreviewUrl(null);
      return;
    }
    setPreviewError(null);
    setPreviewUrl(check.normalized);
  };

  return (
    <section id="share" className="scroll-mt-24 py-16 lg:py-24">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <div className="grid gap-10 rounded-3xl border border-black/8 bg-white p-8 shadow-[0_18px_50px_-28px_rgba(9,9,9,0.16)] lg:grid-cols-12 lg:items-center lg:p-12 dark:border-white/10 dark:bg-[#11151E]">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#2648D6] dark:text-[#7DA0FF]">
              Public Hosting &amp; Sharing
            </p>
            <h2 className="section-heading mt-2 font-display font-semibold text-[#090909] dark:text-[#F3F5F8]">
              Share this <span className="font-editorial font-normal">runway</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
              Designed for free public hosting on GitHub Pages so anyone can browse without signing
              in. The QR code only encodes a verified HTTPS production URL—never localhost, preview
              links, or unresolved placeholders.
            </p>

            {/* Production URL readout */}
            <div className="mt-6 rounded-2xl border border-black/8 bg-[#F3F5F8] p-5 dark:border-white/10 dark:bg-[#090B10]">
              <p className="text-xs font-medium text-[#606060] dark:text-[#939CAD]">
                {resolved.url
                  ? resolved.source === 'custom-domain'
                    ? 'Custom domain URL'
                    : 'GitHub Pages URL'
                  : isPreviewOnly
                    ? 'Temporary preview check (not saved to config)'
                    : 'Production URL pending configuration'}
              </p>

              <p
                className="mt-2 break-all font-mono text-sm text-[#090909] dark:text-[#F3F5F8]"
                data-testid="share-url-readout"
              >
                {activeQrUrl ?? resolved.expectedExample}
              </p>

              {!resolved.url && !isPreviewOnly && resolved.reason && (
                <p className="mt-2 text-xs leading-relaxed text-[#2648D6] dark:text-[#7DA0FF]">
                  {resolved.reason}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!activeQrUrl}
                  onClick={() => activeQrUrl && copyUrl(activeQrUrl)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#2648D6] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D39B0] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>

                <button
                  type="button"
                  disabled={!activeQrUrl}
                  onClick={handleNativeShare}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-black/12 bg-white px-4 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-white/10"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </button>

                <PWAInstallButton />
              </div>

              {shareFeedback && (
                <p className="mt-3 text-xs text-[#4B525F] dark:text-[#C5CCD8]" role="status">
                  {shareFeedback}
                </p>
              )}
            </div>

            {!resolved.url && (
              <form onSubmit={handleTestUrl} className="mt-5 max-w-xl">
                <label
                  htmlFor="qr-url-checker"
                  className="block text-xs font-medium text-[#606060] dark:text-[#939CAD]"
                >
                  Preview a future public URL (local check only)
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="qr-url-checker"
                    type="text"
                    value={previewInput}
                    onChange={(e) => setPreviewInput(e.target.value)}
                    placeholder="https://your-username.github.io/your-repo/"
                    className="min-h-10 flex-1 rounded-xl border border-black/12 bg-[#F3F5F8] px-3 py-2 font-mono text-xs text-[#090909] placeholder:text-[#606060]/60 dark:border-white/15 dark:bg-[#090B10] dark:text-[#F3F5F8] dark:placeholder:text-[#939CAD]/60"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[#090909] px-4 py-2 text-xs font-medium text-white hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
                  >
                    Generate QR
                  </button>
                </div>
                {previewError && (
                  <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
                    {previewError}
                  </p>
                )}
              </form>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="mx-auto flex max-w-sm flex-col items-center rounded-2xl border border-black/8 bg-[#EDF1F6]/70 p-6 text-center dark:border-white/10 dark:bg-[#090B10]">
              {qrPngDataUrl && activeQrUrl ? (
                <>
                  <div className="overflow-hidden rounded-xl bg-white p-3 shadow-sm">
                    <img
                      src={qrPngDataUrl}
                      alt={`QR code linking to ${activeQrUrl}`}
                      className="h-52 w-52"
                      data-testid="qr-code-image"
                    />
                  </div>
                  <p className="mt-4 break-all font-mono text-xs text-[#4B525F] dark:text-[#C5CCD8]">
                    {activeQrUrl}
                  </p>
                  <div className="mt-5 flex w-full items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2648D6] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/12 bg-white px-3 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#F3F5F8] dark:border-white/15 dark:bg-[#161B26] dark:text-[#F3F5F8] dark:hover:bg-white/10"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>SVG</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex min-h-[260px] flex-col items-center justify-center px-4 py-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-black/20 bg-white text-[#606060] dark:border-white/20 dark:bg-[#11151E] dark:text-[#939CAD]">
                    <QrCode className="h-7 w-7" />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-[#090909] dark:text-[#F3F5F8]">
                    QR Code Pending URL
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#606060] dark:text-[#939CAD]">
                    Set <code className="font-mono">githubUsername</code> and{' '}
                    <code className="font-mono">websiteRepo</code> in{' '}
                    <code className="font-mono">src/config/site.ts</code> (or enter a valid HTTPS
                    URL on the left to preview).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
