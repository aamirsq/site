import { ArrowUpRight, ExternalLink, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ProjectCategory, ProjectItem } from '../types/portfolio';
import { computeConstellationLayout } from '../utils/github';
import { formatRelativeDate } from '../utils/sharing';

interface ConstellationViewProps {
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

const WIDTH = 1040;
const HEIGHT = 560;

function categoryLabel(category: ProjectCategory): string {
  switch (category) {
    case 'games':
      return 'Game';
    case 'tools':
      return 'Tool';
    case 'documents':
      return 'Document';
    default:
      return 'Project';
  }
}

export function ConstellationView({ projects, onSelectProject }: ConstellationViewProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const { nodes, edges } = useMemo(
    () => computeConstellationLayout(projects, WIDTH, HEIGHT),
    [projects],
  );

  const nodeMap = useMemo(() => {
    const map = new Map<number, (typeof nodes)[number]>();
    for (const node of nodes) {
      map.set(node.project.id, node);
    }
    return map;
  }, [nodes]);

  const activeNode =
    (hoveredId !== null ? nodeMap.get(hoveredId) : undefined) ??
    nodes.find((n) => n.project.isFeatured) ??
    nodes[0] ??
    null;

  const connectedIds = useMemo(() => {
    const ids = new Set<number>();
    if (!activeNode) return ids;
    ids.add(activeNode.project.id);
    for (const edge of edges) {
      if (edge.fromId === activeNode.project.id) ids.add(edge.toId);
      if (edge.toId === activeNode.project.id) ids.add(edge.fromId);
    }
    return ids;
  }, [activeNode, edges]);

  const hasActiveHover = hoveredId !== null;
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const maxRx = WIDTH * 0.42;
  const maxRy = HEIGHT * 0.39;

  // Faint deterministic background stars for depth without visual clutter
  const bgStars = useMemo(() => {
    const stars: Array<{ x: number; y: number; r: number; o: number }> = [];
    for (let i = 0; i < 48; i += 1) {
      const a = (i * 9301 + 49297) % 233280;
      const b = (i * 4231 + 17293) % 233280;
      stars.push({
        x: Math.round((a / 233280) * WIDTH),
        y: Math.round((b / 233280) * HEIGHT),
        r: i % 5 === 0 ? 1.4 : 0.9,
        o: i % 5 === 0 ? 0.35 : 0.16,
      });
    }
    return stars;
  }, []);

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
      {/* Interactive SVG constellation map */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-900/10 bg-[#0B0F16] lg:col-span-8 dark:border-slate-200/12">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Interactive project constellation showing games on the inner orbit, projects on the middle orbit, and tools and documents on the outer orbit"
          className="h-auto w-full select-none"
          data-testid="constellation-svg"
        >
          {/* Ambient background starfield */}
          {bgStars.map((star, idx) => (
            <circle
              key={idx}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="#CBD5E1"
              opacity={star.o}
            />
          ))}

          {/* Subtle center observatory crosshair */}
          <line x1={cx - 18} y1={cy} x2={cx + 18} y2={cy} stroke="rgba(77,115,255,0.28)" strokeWidth={1} />
          <line x1={cx} y1={cy - 18} x2={cx} y2={cy + 18} stroke="rgba(77,115,255,0.28)" strokeWidth={1} />

          {/* Ambient orbital guide rings */}
          {[0.39, 0.69, 0.96].map((ratio, idx) => (
            <ellipse
              key={ratio}
              cx={cx}
              cy={cy}
              rx={maxRx * ratio}
              ry={maxRy * ratio}
              fill="none"
              stroke={
                idx === 0
                  ? 'rgba(77,115,255,0.38)'
                  : idx === 1
                    ? 'rgba(183,198,226,0.22)'
                    : 'rgba(147,156,173,0.18)'
              }
              strokeWidth={idx === 0 ? 1.25 : 1}
              strokeDasharray={idx === 2 ? '3 6' : undefined}
            />
          ))}

          {/* Quiet orbit labels */}
          <text
            x={cx}
            y={cy - maxRy * 0.39 - 9}
            textAnchor="middle"
            fill="rgba(125,160,255,0.85)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            Games Orbit
          </text>
          <text
            x={cx}
            y={cy - maxRy * 0.69 - 9}
            textAnchor="middle"
            fill="rgba(183,198,226,0.62)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            Projects
          </text>
          <text
            x={cx}
            y={cy - maxRy * 0.96 - 9}
            textAnchor="middle"
            fill="rgba(147,156,173,0.58)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            Tools &amp; Docs
          </text>

          {/* Connecting edges for shared language or topic */}
          {edges.map((edge) => {
            const from = nodeMap.get(edge.fromId);
            const to = nodeMap.get(edge.toId);
            if (!from || !to) return null;

            const isHighlighted =
              hasActiveHover &&
              activeNode &&
              (edge.fromId === activeNode.project.id || edge.toId === activeNode.project.id);

            return (
              <line
                key={`${edge.fromId}-${edge.toId}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={
                  isHighlighted
                    ? 'rgba(77,115,255,0.72)'
                    : 'rgba(183,198,226,0.16)'
                }
                strokeWidth={isHighlighted ? 1.5 : 0.9}
              />
            );
          })}

          {/* Interactive nodes */}
          {nodes.map((node) => {
            const isSelected = activeNode?.project.id === node.project.id;
            const isRelated = connectedIds.has(node.project.id);
            const isGame = node.project.category === 'games';
            const fillColor = node.project.isFeatured
              ? '#7DA0FF'
              : isGame
                ? '#4D73FF'
                : node.project.category === 'tools'
                  ? '#B7C6E2'
                  : '#DCE6FF';

            const showLabel =
              node.project.isFeatured ||
              isGame ||
              isSelected ||
              (hasActiveHover && isRelated);

            const cosA = Math.cos(node.angle);
            const placeBelow = node.orbitRing === 0 || node.orbitRing === 1;
            const labelAnchor = placeBelow
              ? 'middle'
              : Math.abs(cosA) > 0.35
                ? cosA > 0
                  ? 'start'
                  : 'end'
                : 'middle';
            const labelX = placeBelow
              ? 0
              : Math.abs(cosA) > 0.35
                ? cosA > 0
                  ? node.radius + 9
                  : -(node.radius + 9)
                : 0;
            const labelY = placeBelow
              ? node.radius + 16
              : Math.abs(cosA) > 0.35
                ? 4
                : Math.sin(node.angle) < 0
                  ? -(node.radius + 10)
                  : node.radius + 16;

            return (
              <g
                key={node.project.id}
                transform={`translate(${node.x}, ${node.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.project.name} (${categoryLabel(node.project.category)}) — open details`}
                onClick={() => onSelectProject(node.project)}
                onMouseEnter={() => setHoveredId(node.project.id)}
                onFocus={() => setHoveredId(node.project.id)}
                onMouseLeave={() => setHoveredId(null)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectProject(node.project);
                  }
                }}
                className="cursor-pointer outline-none"
                style={{
                  opacity: hasActiveHover && !isRelated ? 0.32 : 1,
                  transition: 'opacity 180ms ease',
                }}
              >
                {(isSelected || node.project.isFeatured) && (
                  <circle
                    r={node.radius + 9}
                    fill="none"
                    stroke="rgba(77,115,255,0.52)"
                    strokeWidth={1.25}
                  />
                )}
                <circle
                  r={node.radius}
                  fill={fillColor}
                  fillOpacity={0.94}
                  stroke="#090B10"
                  strokeWidth={2}
                />
                {showLabel && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={labelAnchor}
                    fill={isSelected || node.project.isFeatured ? '#FFFFFF' : 'rgba(226,232,240,0.92)'}
                    fontSize={node.project.isFeatured ? 12 : 10.5}
                    fontWeight={isSelected || node.project.isFeatured ? 600 : 500}
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {node.project.name.length > 18
                      ? `${node.project.name.slice(0, 16)}…`
                      : node.project.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {projects.length > 18 && (
          <p className="border-t border-white/10 px-4 py-2.5 text-xs text-[#939CAD]">
            Showing 18 highlighted repositories across three orbits. Hover or focus any node for connections, or switch to Board / List to browse all {projects.length}.
          </p>
        )}
      </div>

      {/* Inspector panel for the active constellation node */}
      <aside className="flex flex-col justify-between rounded-2xl border border-black/8 bg-white p-6 lg:col-span-4 dark:border-white/10 dark:bg-[#11151E]">
        {activeNode ? (
          <>
            <div>
              <p className="text-xs font-medium text-[#2648D6] dark:text-[#7DA0FF]">
                {activeNode.project.isFeatured ? 'Featured · ' : ''}
                {categoryLabel(activeNode.project.category)}
                {activeNode.project.language && (
                  <>
                    <span className="mx-2 text-black/25 dark:text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-[#606060] dark:text-[#939CAD]">
                      {activeNode.project.language}
                    </span>
                  </>
                )}
              </p>

              <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#090909] dark:text-[#F3F5F8]">
                {activeNode.project.name}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#4B525F] dark:text-[#C5CCD8]">
                {activeNode.project.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#606060] dark:text-[#939CAD]">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeNode.project.stars}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Updated {formatRelativeDate(activeNode.project.pushedAt)}
                </span>
              </div>

              {activeNode.project.topics.length > 0 && (
                <p className="mt-4 text-xs text-[#606060] dark:text-[#939CAD]">
                  {activeNode.project.topics.slice(0, 6).join(' · ')}
                </p>
              )}
            </div>

            <div className="mt-8 flex flex-col gap-2.5 border-t border-black/8 pt-5 dark:border-white/10">
              <button
                type="button"
                onClick={() => onSelectProject(activeNode.project)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#090909] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#23262F] dark:bg-white dark:text-[#090909] dark:hover:bg-[#E4E8F0]"
              >
                <span>Open Details</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={activeNode.project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/12 px-3 py-2 text-xs font-medium text-[#090909] transition-colors hover:bg-[#EDF1F6] dark:border-white/15 dark:text-[#F3F5F8] dark:hover:bg-white/5"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {activeNode.project.demoUrl && (
                  <a
                    href={activeNode.project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2648D6] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D39B0] dark:bg-[#4D73FF] dark:hover:bg-[#6485FF]"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#606060] dark:text-[#939CAD]">
            Select a node to inspect repository details.
          </p>
        )}
      </aside>
    </div>
  );
}
