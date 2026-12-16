"use client";

import { ArrowUpRight } from "lucide-react";

import type { SiteContent } from "@/lib/site-content";
import { TypewriterCarousel } from "./TypewriterCarousel";

export function Hero({ siteContent }: { siteContent: SiteContent }) {
  const github = siteContent.socials.find((x) => x.label === "GitHub")?.href;
  const scholar = siteContent.socials.find(
    (x) => x.label === "Google Scholar"
  )?.href;

  return (
    <section id="home" className="section">
      <div className="container">
        <div className="flex flex-col gap-12 pt-20 pb-16 sm:pt-28 sm:pb-24">
          <div className="flex flex-col gap-5">
            <div className="sectionEyebrow">{siteContent.profile.title}</div>
            <h1 className="max-w-3xl text-[clamp(2.3rem,5.2vw,3.7rem)] font-semibold leading-[1.06] tracking-[-0.04em]">
              {siteContent.profile.name}
            </h1>
            <p className="max-w-2xl text-[15.5px] leading-8 text-[color:var(--muted)]">
              {siteContent.hero.description}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-[color:var(--muted)]">
              <span className="pageMeta">MBTI</span>
              <span className="font-medium tracking-[0.08em] text-[color:var(--text)]">
                {siteContent.about.mbti}
              </span>
              <span>{siteContent.about.mbtiLabel}</span>
            </div>
          </div>

          <div className="grid gap-6 border-t border-[color:var(--border)] pt-6 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="min-w-0">
              <div className="pageMeta">{siteContent.hero.badgeLabel}</div>
              <p className="mt-2 min-h-[26px] text-[14px] leading-7 text-[color:var(--muted)]">
                <TypewriterCarousel texts={siteContent.hero.carouselTexts} />
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {github ? (
                <a
                  className="button buttonPrimary"
                  href={github}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ArrowUpRight size={15} />
                  <span>GitHub</span>
                </a>
              ) : null}
              {scholar ? (
                <a
                  className="button"
                  href={scholar}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ArrowUpRight size={15} />
                  <span>Scholar</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
