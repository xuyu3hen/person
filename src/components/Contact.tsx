"use client";

import { Copy, Github, GitBranch, Link2, Mail, MapPin, MessageSquare, Play } from "lucide-react";

import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import type { SiteContent } from "@/lib/site-content";

import { SectionHeader } from "./SectionHeader";

function SocialIcon({ label }: { label: string }) {
  switch (label.toLowerCase()) {
    case "github":
      return <Github size={17} />;
    case "知乎":
      return <MessageSquare size={17} />;
    case "bilibili":
      return <Play size={17} />;
    case "gitee":
      return <GitBranch size={17} />;
    default:
      return <Link2 size={17} />;
  }
}

export function Contact({ siteContent }: { siteContent: SiteContent }) {
  const { copy, copied } = useCopyToClipboard();
  const socials = siteContent.socials.filter((s) => s.href.trim().length > 0);

  return (
    <section id="contact" className="section sectionPad">
      <div className="container">
        <SectionHeader
          eyebrow="Contact"
          title="联系方式"
          description={siteContent.contactSection.description}
        />

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card flex flex-col p-6 sm:p-7">
            <div className="pageMeta">Email</div>
            <div className="mt-3 text-[16px] font-medium break-all">
              {siteContent.profile.email}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="button"
                onClick={async () => {
                  await copy(siteContent.profile.email);
                }}
              >
                <Copy size={14} />
                <span>{copied ? "已复制" : "复制"}</span>
              </button>
              <a
                className="button buttonPrimary"
                href={`mailto:${siteContent.profile.email}`}
              >
                <Mail size={14} />
                <span>写邮件</span>
              </a>
            </div>
            <div className="mt-auto flex items-center gap-2 border-t border-[color:var(--border)] pt-4 text-[12px] text-[color:var(--muted)]">
              <MapPin size={13} />
              <span>{siteContent.profile.location}</span>
              <span className="text-[color:var(--faint)]">·</span>
              <span>{siteContent.profile.timezone}</span>
            </div>
          </div>

          <div className="card flex flex-col p-6 sm:p-7">
            <div className="pageMeta">Social</div>
            <div className="mt-3 text-[13px] leading-6 text-[color:var(--muted)]">
              在以下平台找到我，点击图标直接跳转主页。
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-[color:var(--border)] text-[color:var(--muted)] transition-colors hover:border-[color:var(--border-strong)] hover:text-[color:var(--text)]"
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  title={s.label}
                >
                  <SocialIcon label={s.label} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
