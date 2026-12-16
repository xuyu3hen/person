import { SectionHeader } from "./SectionHeader";

import type { SiteContent } from "@/lib/site-content";

export function About({ siteContent }: { siteContent: SiteContent }) {
  return (
    <section id="about" className="section sectionPad">
      <div className="container">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <SectionHeader
            eyebrow="About"
            title="关于我"
            description={siteContent.about.description}
          />

          <div className="card flex flex-col gap-6 p-6 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="pageMeta">MBTI</span>
                <span className="text-[15px] font-medium tracking-[0.08em]">
                  {siteContent.about.mbti}
                </span>
                <span className="text-[12px] text-[color:var(--muted)]">
                  {siteContent.about.mbtiLabel}
                </span>
              </div>
              <div className="pageMeta">{siteContent.about.systemLabel}</div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {siteContent.about.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[color:var(--border)] pt-5 sm:grid-cols-2">
              <div>
                <div className="pageMeta">Email</div>
                <div className="mt-1.5 text-[13.5px] break-all">
                  {siteContent.profile.email}
                </div>
              </div>
              <div>
                <div className="pageMeta">Location</div>
                <div className="mt-1.5 text-[13.5px]">
                  {siteContent.profile.location}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
