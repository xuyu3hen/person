import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { formatDay } from "@/lib/date-format";

import { SectionHeader } from "./SectionHeader";

type PublicNote = {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  createdAt: string;
};

export function PublicNotesPreview({ notes }: { notes?: PublicNote[] }) {
  const items = notes ?? [];

  return (
    <section id="notes-preview" className="section">
      <div className="container py-14">
        <SectionHeader
          eyebrow="Public Notes"
          title="公开笔记"
          description="前台文章卡片直接读取后台设置为 public 的内容，你在后台发布后，这里会自动更新。"
        />

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {items.length > 0 ? (
            items.map((note) => (
              <Link
                key={note.id}
                href={`/posts/${note.id}`}
                className="card flex flex-col p-6 transition-colors hover:border-[color:var(--border-strong)]"
              >
                <div className="pageMeta">
                  {formatDay(note.createdAt)}
                </div>
                <div className="mt-3 text-[16px] font-semibold tracking-[-0.01em]">
                  {note.title}
                </div>
                <p className="mt-3 text-[13.5px] leading-6 text-[color:var(--muted)]">
                  {note.summary}
                </p>
                {note.tags.length ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {note.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </Link>
            ))
          ) : (
            <div className="empty lg:col-span-2">
              暂无公开笔记，去后台把重要内容设为 public 后，这里会自动出现。
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-end">
          <Link href="/timeline/?type=article" className="button">
            <span>查看全部文章</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
