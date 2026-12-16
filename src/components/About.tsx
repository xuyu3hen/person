import { SectionHeader } from "./SectionHeader";

import type { SiteContent } from "@/lib/site-content";

export function About({ siteContent }: { siteContent: SiteContent }) {
  return (
    <section id="about" className="section sectionPad">
      <div className="container">
        <SectionHeader title="关于我" />

        <div className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 border-t border-[color:var(--border)] pt-6">
          <span className="pageMeta">MBTI</span>
          <span className="text-[15px] font-medium tracking-[0.08em]">
            {siteContent.about.mbti}
          </span>
          <span className="text-[13px] text-[color:var(--muted)]">
            {siteContent.about.mbtiLabel}
          </span>
        </div>
      </div>
    </section>
  );
}
