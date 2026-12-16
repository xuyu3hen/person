"use client";

import { MessageSquare, Play, Link2, Mail, MapPin } from "lucide-react";

import type { SiteContent } from "@/lib/site-content";
import { TypewriterCarousel } from "./TypewriterCarousel";

function SocialIcon({ label }: { label: string }) {
  switch (label.toLowerCase()) {
    case "知乎":
      return <MessageSquare size={14} />;
    case "bilibili":
      return <Play size={14} />;
    default:
      return <Link2 size={14} />;
  }
}

export function Hero({ siteContent }: { siteContent: SiteContent }) {
  const socials = siteContent.socials.filter((s) => s.href.trim().length > 0);
  const mbtiLabel = siteContent.about.mbtiLabel.trim();

  return (
    <section id="home" className="section">
      <div className="container">
        <div className="flex flex-col gap-8 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="flex flex-col gap-4">
            <h1 className="max-w-3xl text-[clamp(2.3rem,5.2vw,3.7rem)] font-semibold leading-[1.06] tracking-[-0.04em]">
              {siteContent.profile.name}
            </h1>
            <p className="max-w-2xl text-[15px] leading-7 text-[color:var(--muted)]">
              {siteContent.hero.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[color:var(--muted)]">
            <span className="flex items-baseline gap-2">
              <span className="pageMeta">MBTI</span>
              <span className="font-medium tracking-[0.06em] text-[color:var(--text)]">
                {siteContent.about.mbti}
              </span>
              {mbtiLabel ? (
                <>
                  <span className="text-[color:var(--faint)]">·</span>
                  <span>{mbtiLabel}</span>
                </>
              ) : null}
            </span>
            <span className="hidden h-3 w-px bg-[color:var(--border)] sm:block" />
            <a
              className="flex items-center gap-1.5 transition-colors hover:text-[color:var(--text)]"
              href={`mailto:${siteContent.profile.email}`}
            >
              <Mail size={13} />
              <span>{siteContent.profile.email}</span>
            </a>
            <span className="hidden h-3 w-px bg-[color:var(--border)] sm:block" />
            <span className="flex items-center gap-1.5">
              <MapPin size={13} />
              <span>{siteContent.profile.location}</span>
              <span className="text-[color:var(--faint)]">·</span>
              <span>{siteContent.profile.timezone}</span>
            </span>
            {socials.length ? (
              <>
                <span className="hidden h-3 w-px bg-[color:var(--border)] sm:block" />
                <span className="flex items-center gap-1">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      className="flex h-6 w-6 items-center justify-center rounded-[4px] text-[color:var(--muted)] transition-colors hover:bg-[color:var(--surface)] hover:text-[color:var(--text)]"
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={s.label}
                      title={s.label}
                    >
                      <SocialIcon label={s.label} />
                    </a>
                  ))}
                </span>
              </>
            ) : null}
          </div>

          <div className="border-t border-[color:var(--border)] pt-5">
            <div className="pageMeta">{siteContent.hero.badgeLabel}</div>
            <p className="mt-1.5 min-h-[26px] text-[14px] leading-7 text-[color:var(--muted)]">
              <TypewriterCarousel texts={siteContent.hero.carouselTexts} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
