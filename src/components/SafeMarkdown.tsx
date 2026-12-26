import { useMemo } from 'react';
import { type InlineToken, parseMarkdownSafe } from '../utils/markdown';

interface SafeMarkdownProps {
  content: string;
}

function renderInline(tokens: InlineToken[]) {
  return tokens.map((token, idx) => {
    switch (token.kind) {
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
            {token.value}
          </strong>
        );
      case 'code':
        return (
          <code
            key={idx}
            className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[#2648D6]/50 underline-offset-2 transition-colors hover:text-[#2648D6] dark:decoration-[#4D73FF]/50 dark:hover:text-[#7DA0FF]"
          >
            {token.label}
          </a>
        );
      case 'text':
      default:
        return <span key={idx}>{token.value}</span>;
    }
  });
}

export function SafeMarkdown({ content }: SafeMarkdownProps) {
  const blocks = useMemo(() => parseMarkdownSafe(content), [content]);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      {blocks.map((block, idx) => {
        switch (block.kind) {
          case 'heading': {
            const cls =
              block.level === 1
                ? 'font-display text-xl font-semibold text-slate-900 dark:text-slate-50 pt-2'
                : block.level === 2
                  ? 'font-display text-lg font-semibold text-slate-900 dark:text-slate-50 pt-2'
                  : 'font-display text-base font-semibold text-slate-900 dark:text-slate-100 pt-1';
            return (
              <h3 key={idx} className={cls}>
                {renderInline(block.tokens)}
              </h3>
            );
          }
          case 'list':
            return (
              <ul key={idx} className="list-disc space-y-1.5 pl-5">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          case 'quote':
            return (
              <blockquote
                key={idx}
                className="rounded-lg bg-slate-100 px-4 py-3 text-slate-600 italic dark:bg-white/[0.04] dark:text-slate-300"
              >
                {renderInline(block.tokens)}
              </blockquote>
            );
          case 'code':
            return (
              <pre
                key={idx}
                className="overflow-x-auto rounded-lg border border-slate-900/10 bg-[#0B0F16] p-4 font-mono text-xs text-slate-200 dark:border-slate-200/12"
              >
                <code>{block.content}</code>
              </pre>
            );
          case 'rule':
            return (
              <hr key={idx} className="border-slate-900/10 dark:border-slate-200/10" />
            );
          case 'paragraph':
          default:
            return <p key={idx}>{renderInline(block.tokens)}</p>;
        }
      })}
    </div>
  );
}
