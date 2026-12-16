import type { SiteContent } from "@/lib/site-content";

export function TechStack({ siteContent }: { siteContent: SiteContent }) {
  return (
    <section className="section sectionPad">
      <div className="container">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="card p-6 sm:p-7">
            <div className="text-[13px] font-semibold tracking-tight">
              技术栈 / 工具
            </div>
            <div className="mt-5 flex flex-col">
              {siteContent.researchSection.stats.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between gap-4 border-t border-[color:var(--border)] py-3 first:border-t-0 first:pt-0"
                >
                  <div className="text-[13px]">{s.label}</div>
                  <div className="mono">{s.value}%</div>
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
                <span key={t} className="tag">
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
