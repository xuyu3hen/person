import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g);
  return parts.filter(Boolean).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[color:var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded-[3px] border border-[color:var(--border)] bg-[color:var(--surface)] px-1.5 py-0.5 font-mono text-[0.92em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (link) {
      return (
        <a
          key={i}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="text-[color:var(--accent)] underline underline-offset-4"
        >
          {link[1]}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

/**
 * 全站统一的 Markdown 渲染：查看、预览与时间流共用，保证所见即所得。
 * 支持标题、加粗、斜体、行内代码、代码块、引用、有序/无序列表、链接与分隔线。
 */
export function MarkdownContent({
  content,
  className = "",
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listBuffer: { ordered: boolean; items: string[] } | null = null;
  let codeBuffer: string[] | null = null;

  const flushList = () => {
    if (!listBuffer) return;
    const items = listBuffer.items.map((item, i) => (
      <li key={i} className="pl-1">
        {renderInline(item)}
      </li>
    ));
    blocks.push(
      listBuffer.ordered ? (
        <ol key={`l${blocks.length}`} className="ml-5 list-decimal space-y-1">
          {items}
        </ol>
      ) : (
        <ul key={`l${blocks.length}`} className="ml-5 list-disc space-y-1">
          {items}
        </ul>
      )
    );
    listBuffer = null;
  };

  const flushCode = () => {
    if (!codeBuffer) return;
    blocks.push(
      <pre
        key={`c${blocks.length}`}
        className="overflow-x-auto rounded-[6px] border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-3 font-mono text-[12.5px] leading-6"
      >
        <code>{codeBuffer.join("\n")}</code>
      </pre>
    );
    codeBuffer = null;
  };

  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) {
      flushList();
      if (codeBuffer) {
        flushCode();
      } else {
        codeBuffer = [];
      }
      return;
    }
    if (codeBuffer) {
      codeBuffer.push(line);
      return;
    }
    if (!line.trim()) {
      flushList();
      return;
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      flushList();
      blocks.push(
        <hr key={`h${index}`} className="border-0 border-t border-[color:var(--border)]" />
      );
      return;
    }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flushList();
      const level = heading[1].length;
      const sizes: Record<number, string> = {
        1: "text-[20px]",
        2: "text-[17px]",
        3: "text-[15.5px]",
        4: "text-[14.5px]",
      };
      blocks.push(
        <div
          key={`h${index}`}
          className={`${sizes[level]} font-semibold tracking-[-0.01em] text-[color:var(--text)]`}
        >
          {renderInline(heading[2])}
        </div>
      );
      return;
    }
    if (/^>\s?/.test(line)) {
      flushList();
      blocks.push(
        <blockquote
          key={`q${index}`}
          className="border-l border-[color:var(--border-strong)] pl-3 text-[color:var(--muted)]"
        >
          {renderInline(line.replace(/^>\s?/, ""))}
        </blockquote>
      );
      return;
    }
    const ordered = line.match(/^\d+\.\s+(.*)$/);
    if (ordered) {
      if (!listBuffer || !listBuffer.ordered) {
        flushList();
        listBuffer = { ordered: true, items: [] };
      }
      listBuffer.items.push(ordered[1]);
      return;
    }
    const unordered = line.match(/^[-*+]\s+(.*)$/);
    if (unordered) {
      if (!listBuffer || listBuffer.ordered) {
        flushList();
        listBuffer = { ordered: false, items: [] };
      }
      listBuffer.items.push(unordered[1]);
      return;
    }
    flushList();
    blocks.push(
      <p key={`p${index}`} className="leading-7">
        {renderInline(line)}
      </p>
    );
  });

  flushList();
  flushCode();

  if (!blocks.length) {
    return (
      <div className={`text-[13px] text-[color:var(--muted)] ${className}`}>还没有内容</div>
    );
  }

  return (
    <div className={`flex flex-col gap-2.5 text-[14px] text-[color:var(--text)] ${className}`}>
      {blocks}
    </div>
  );
}
