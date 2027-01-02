import React, {useMemo} from 'react';
import {type InlineNode, parseInlineMarkdown, parseMarkdownBlocks} from '../lib/markdown';
import {C} from './theme';

function renderInline(nodes: InlineNode[], keyPrefix = 'i'): React.ReactNode[] {
  return nodes.map((node, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (node.type) {
      case 'text': {
        if (!node.value.includes('\n')) return <React.Fragment key={key}>{node.value}</React.Fragment>;
        const parts = node.value.split('\n');
        return (
          <React.Fragment key={key}>
            {parts.map((part, pIdx) => (
              <React.Fragment key={`${key}-l${pIdx}`}>
                {pIdx > 0 && <br />}
                {part}
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      }
      case 'strong':
        return (
          <strong key={key} style={{fontWeight: 700, color: 'inherit'}}>
            {renderInline(node.children, key)}
          </strong>
        );
      case 'em':
        return (
          <em key={key} style={{fontStyle: 'italic', color: 'inherit'}}>
            {renderInline(node.children, key)}
          </em>
        );
      case 'strike':
        return (
          <del key={key} style={{opacity: 0.72, color: 'inherit'}}>
            {renderInline(node.children, key)}
          </del>
        );
      case 'code':
        return (
          <code
            key={key}
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: '0.9em',
              padding: '2px 6px',
              borderRadius: 8,
              backgroundColor: C.muted,
              border: `1px solid ${C.line}`,
              color: C.ink,
            }}
          >
            {node.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={key}
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: 'inherit',
              textDecoration: 'underline',
              textUnderlineOffset: 3,
              textDecorationColor: C.soft,
              fontWeight: 600,
            }}
          >
            {renderInline(node.children, key)}
          </a>
        );
    }
  });
}

/** Inline-only safe markdown renderer for single-line AI tips or notes. */
export const InlineMarkdown = React.memo(function InlineMarkdown({
  text,
  color,
  fontSize,
  lineHeight,
  fontWeight,
}: {
  text: string;
  color?: string;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
}) {
  const nodes = useMemo(() => parseInlineMarkdown(text), [text]);
  return (
    <span style={{color, fontSize, lineHeight, fontWeight}}>
      {renderInline(nodes, 'inl')}
    </span>
  );
});

/** Safe, calm editorial markdown renderer for AI responses (no dangerouslySetInnerHTML). */
export const MarkdownText = React.memo(function MarkdownText({
  text,
  color = C.ink,
  fontSize = 14,
  lineHeight = 1.58,
  fontWeight = 450,
  compact = false,
}: {
  text: string;
  color?: string;
  fontSize?: number;
  lineHeight?: number;
  fontWeight?: number;
  compact?: boolean;
}) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);
  const gap = compact ? 6 : 8;

  if (blocks.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap,
        fontSize,
        lineHeight,
        fontWeight,
        color,
        wordBreak: 'break-word',
      }}
    >
      {blocks.map((block, idx) => {
        const key = `b-${idx}`;
        switch (block.type) {
          case 'heading': {
            const sizeBoost = block.level === 1 ? 2.5 : block.level === 2 ? 1.5 : block.level === 3 ? 0.5 : 0;
            return (
              <div
                key={key}
                style={{
                  fontSize: fontSize + sizeBoost,
                  fontWeight: 700,
                  lineHeight: 1.35,
                  letterSpacing: '-0.01em',
                  marginTop: idx > 0 ? (compact ? 2 : 4) : 0,
                  color: 'inherit',
                }}
              >
                {renderInline(block.children, key)}
              </div>
            );
          }
          case 'paragraph':
            return (
              <p key={key} style={{margin: 0, color: 'inherit'}}>
                {renderInline(block.children, key)}
              </p>
            );
          case 'ul':
            return (
              <ul
                key={key}
                style={{
                  margin: 0,
                  paddingLeft: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: compact ? 3 : 4,
                  listStyleType: 'disc',
                }}
              >
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-li-${iIdx}`} style={{paddingLeft: 2}}>
                    {renderInline(item, `${key}-li-${iIdx}`)}
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol
                key={key}
                style={{
                  margin: 0,
                  paddingLeft: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: compact ? 3 : 4,
                  listStyleType: 'decimal',
                }}
              >
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ol-${iIdx}`} style={{paddingLeft: 2}}>
                    {renderInline(item, `${key}-ol-${iIdx}`)}
                  </li>
                ))}
              </ol>
            );
          case 'blockquote':
            return (
              <blockquote
                key={key}
                style={{
                  margin: 0,
                  padding: '6px 12px',
                  borderLeft: `2px solid ${C.line}`,
                  backgroundColor: C.muted,
                  borderRadius: '0 8px 8px 0',
                  color: C.soft,
                  fontSize: Math.max(12.5, fontSize - 0.5),
                }}
              >
                {renderInline(block.children, key)}
              </blockquote>
            );
          case 'codeblock':
            return (
              <pre
                key={key}
                className="bk-scroll"
                style={{
                  margin: 0,
                  padding: '8px 12px',
                  borderRadius: 12,
                  backgroundColor: C.muted,
                  border: `1px solid ${C.line}`,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  fontSize: Math.max(12, fontSize - 1.5),
                  lineHeight: 1.5,
                  overflowX: 'auto',
                  color: C.ink,
                }}
              >
                <code>{block.value}</code>
              </pre>
            );
          case 'table':
            return (
              <div
                key={key}
                className="bk-scroll"
                style={{
                  overflowX: 'auto',
                  borderRadius: 12,
                  border: `1px solid ${C.line}`,
                }}
              >
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: Math.max(12.5, fontSize - 1),
                  }}
                >
                  <thead>
                    <tr style={{backgroundColor: C.muted}}>
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={`${key}-h-${hIdx}`}
                          style={{
                            textAlign: 'left',
                            padding: '6px 8px',
                            fontWeight: 700,
                            borderBottom: `1px solid ${C.line}`,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {renderInline(h, `${key}-h-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-r-${rIdx}`}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={`${key}-c-${rIdx}-${cIdx}`}
                            style={{
                              padding: '6px 8px',
                              borderBottom: rIdx < block.rows.length - 1 ? `1px solid ${C.line}` : 'none',
                              verticalAlign: 'top',
                            }}
                          >
                            {renderInline(cell, `${key}-c-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'hr':
            return (
              <hr
                key={key}
                style={{
                  margin: '2px 0',
                  border: 'none',
                  borderTop: `1px solid ${C.line}`,
                }}
              />
            );
        }
      })}
    </div>
  );
});
