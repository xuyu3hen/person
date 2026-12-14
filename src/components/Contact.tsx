"use client";

import { Copy, Github, GitBranch, Link2, Mail, MapPin, MessageSquare, Play } from "lucide-react";

import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import type { SiteContent } from "@/lib/site-content";

import { SectionHeader } from "./SectionHeader";

function SocialIcon({ label }: { label: string }) {
  switch (label.toLowerCase()) {
    case "github":
      return <Github size={18} />;
    case "知乎":
      return <MessageSquare size={18} />;
    case "bilibili":
      return <Play size={18} />;
    case "gitee":
      return <GitBranch size={18} />;
    default:
      return <Link2 size={18} />;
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

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="card relative overflow-hidden p-6 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--accent)_55%,transparent),transparent)] opacity-70"
            />
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">
              Email
            </div>
            <div className="mt-3 text-[17px] font-medium break-all text-[color:var(--text)]">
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
                <Copy size={15} />
                <span>{copied ? "已复制" : "复制"}</span>
              </button>
              <a
                className="button buttonPrimary"
                href={`mailto:${siteContent.profile.email}`}
              >
                <Mail size={15} />
                <span>写邮件</span>
              </a>
            </div>
            <div className="mt-6 flex items-center gap-2 border-t border-[color:color-mix(in_srgb,var(--border)_75%,transparent)] pt-4 text-[12px] text-[color:var(--muted)]">
              <MapPin size={13} />
              <span>{siteContent.profile.location}</span>
              <span className="opacity-60">·</span>
              <span>{siteContent.profile.timezone}</span>
            </div>
          </div>

          <div className="card p-6 sm:p-7">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">
              Social
            </div>
            <div className="mt-3 text-[13.5px] leading-6 text-[color:var(--muted)]">
              在以下平台找到我，点击图标直接跳转主页。
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {socials.map((s) => (
                <a
                  key={s.label}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-[color:var(--border)] text-[color:var(--muted)] transition-colors hover:border-[color:color-mix(in_srgb,var(--accent)_32%,var(--border))] hover:text-[color:var(--accent)]"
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
