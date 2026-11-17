import React from 'react';

// Renders the small Markdown subset Gemini uses in BMET Consult replies
// (headings, bold, inline code, bullet and numbered lists, horizontal rules)
// as React elements. No HTML is injected, so model output cannot add markup.

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*(?!\s)[^*]+?(?<!\s)\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      out.push(
        <strong key={`${keyPrefix}-b${i++}`} className="font-semibold text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*')) {
      out.push(
        <em key={`${keyPrefix}-i${i++}`} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      out.push(
        <code key={`${keyPrefix}-c${i++}`} className="font-mono px-1 rounded bg-slate-800 text-emerald-300">
          {token.slice(1, -1)}
        </code>
      );
    }
    last = match.index + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type ListBlock = { kind: 'ul' | 'ol'; items: string[]; start: number };

export default function ConsultMarkdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let list: ListBlock | null = null;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      const k = `p${blocks.length}`;
      blocks.push(
        <p key={k} className="my-1">
          {para.map((l, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <br />}
              {renderInline(l, `${k}-${idx}`)}
            </React.Fragment>
          ))}
        </p>
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const k = `l${blocks.length}`;
      const items = list.items.map((it, idx) => <li key={idx}>{renderInline(it, `${k}-${idx}`)}</li>);
      blocks.push(
        list.kind === 'ul' ? (
          <ul key={k} className="list-disc pl-4 my-1 space-y-0.5">{items}</ul>
        ) : (
          <ol key={k} start={list.start} className="list-decimal pl-4 my-1 space-y-0.5">{items}</ol>
        )
      );
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = line.match(/^\s*#{1,6}\s+(.*)$/);
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);

    if (!line.trim()) {
      flushPara();
      flushList();
    } else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flushPara();
      flushList();
      blocks.push(<hr key={`hr${blocks.length}`} className="my-2 border-slate-700" />);
    } else if (heading) {
      flushPara();
      flushList();
      const k = `h${blocks.length}`;
      blocks.push(
        <p key={k} className="mt-2 mb-1 font-semibold text-slate-50">
          {renderInline(heading[1].replace(/\*\*/g, ''), k)}
        </p>
      );
    } else if (bullet || numbered) {
      flushPara();
      const kind = bullet ? 'ul' : 'ol';
      const item = bullet ? bullet[1] : numbered![2];
      if (!list || list.kind !== kind) {
        flushList();
        list = { kind, items: [], start: numbered ? parseInt(numbered[1], 10) : 1 };
      }
      list.items.push(item);
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return <>{blocks}</>;
}
