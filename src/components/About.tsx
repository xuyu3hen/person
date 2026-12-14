import { SectionHeader } from "./SectionHeader";

import type { SiteContent } from "@/lib/site-content";

function MBTIBadge({ mbti, mbtiLabel }: { mbti: string; mbtiLabel: string }) {
  const letters = mbti.trim().slice(0, 4).split("");

  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1.5">
        {letters.map((char) => (
          <div
            key={char}
            title={mbtiLabel}
            className="flex h-11 w-9 items-center justify-center rounded-lg border border-[color:color-mix(in_srgb,var(--accent)_22%,var(--border))] bg-[color:color-mix(in_srgb,var(--accent)_10%,transparent)] text-[15px] font-bold text-[color:var(--accent)]"
          >
            {char}
          </div>
        ))}
      </div>
      <div className="flex flex-col">
        <span className="text-[12px] font-semibold tracking-[0.08em]">
          {mbti}
        </span>
        <span className="text-[11px] text-[color:var(--muted)]">
          {mbtiLabel}
        </span>
      </div>
    </div>
  );
}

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

          <div className="card relative overflow-hidden p-6 sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--accent)_58%,transparent),transparent)] opacity-70"
            />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <MBTIBadge
                mbti={siteContent.about.mbti}
                mbtiLabel={siteContent.about.mbtiLabel}
              />
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">
                {siteContent.about.systemLabel}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {siteContent.about.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[color:var(--border)] px-3 py-1 text-[12px] text-[color:var(--muted)]"
                >
                  {t}
                </span>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[color:color-mix(in_srgb,var(--border)_80%,transparent)] pt-5 sm:grid-cols-2">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">
                  Email
                </div>
                <div className="mt-1.5 text-[13.5px] break-all">
                  {siteContent.profile.email}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[color:var(--muted)]">
                  Location
                </div>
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
