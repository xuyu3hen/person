import { SectionHeader } from "./SectionHeader";

import type { SiteContent } from "@/lib/site-content";

export function Research({ siteContent }: { siteContent: SiteContent }) {
  return (
    <section id="research" className="section sectionPad">
      <div className="container">
        <SectionHeader
          eyebrow="Research"
          title="研究方向"
          description={siteContent.researchSection.description}
        />

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {siteContent.researchAreas.map((r, index) => (
            <div key={r.title} className="card relative overflow-hidden p-6">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-mono text-[color:var(--accent)]">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-[color:var(--muted)]">
                  Research Track
                </div>
              </div>
              <div className="mt-4 text-[16px] font-semibold tracking-tight">
                {r.title}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.keywords.map((k) => (
                  <span
                    key={k}
                    className="rounded-full border border-[color:var(--border)] px-2.5 py-0.5 text-[11px] font-mono text-[color:var(--muted)]"
                  >
                    {k}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-[13.5px] leading-6 text-[color:var(--muted)]">
                {r.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-6 sm:p-7">
            <div className="text-[13px] font-semibold tracking-tight">
              技术栈 / 工具
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4">
              {siteContent.researchSection.stats.map((s) => (
                <div key={s.label} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="text-[13px]">{s.label}</div>
                    <div className="text-[11px] font-mono text-[color:var(--muted)]">
                      {s.value}%
                    </div>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[color:color-mix(in_srgb,var(--border)_55%,transparent)]">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,color-mix(in_srgb,var(--accent)_80%,white),var(--accent-strong))]"
                      style={{ width: `${s.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6 sm:p-7">
            <div className="text-[13px] font-semibold tracking-tight">
              {siteContent.researchSection.methodologyTitle}
            </div>
            <div className="mt-4 text-[13.5px] leading-6 text-[color:var(--muted)]">
              {siteContent.researchSection.methodologyDescription}
            </div>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {siteContent.researchSection.methodologyTags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[color:var(--border)] px-2.5 py-0.5 text-[11px] text-[color:var(--muted)]"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
