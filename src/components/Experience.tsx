import type { SiteContent } from "@/lib/site-content";

import { SectionHeader } from "./SectionHeader";

export function Experience({ siteContent }: { siteContent: SiteContent }) {
  const hasAwards = siteContent.awards.length > 0;
  const hasTalks = siteContent.talks.length > 0;

  return (
    <section id="experience" className="section sectionPad">
      <div className="container">
        <SectionHeader
          eyebrow="Experience"
          title="履历与经历"
          description={siteContent.experienceSection.description}
        />

        <div className="mt-10 flex flex-col">
          {siteContent.experience.map((item, index) => (
            <div
              key={`${item.org}-${item.time}`}
              className={
                "grid grid-cols-1 gap-3 py-6 md:grid-cols-[160px_1fr] md:gap-8 " +
                (index > 0
                  ? "border-t border-[color:color-mix(in_srgb,var(--border)_75%,transparent)]"
                  : "")
              }
            >
              <div className="text-[12px] font-mono text-[color:var(--muted)]">
                {item.time}
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-[16px] font-semibold tracking-tight">
                    {item.role}
                  </div>
                  <div className="text-[13px] text-[color:var(--muted)]">
                    {item.org}
                  </div>
                </div>
                <ul className="flex flex-col gap-1.5 text-[13.5px] leading-6 text-[color:var(--muted)]">
                  {item.bullets.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="mt-[9px] h-[3px] w-[3px] shrink-0 rounded-full bg-[color:var(--accent)]" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {hasAwards || hasTalks ? (
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {hasAwards ? (
              <div className="card p-6">
                <div className="text-[13px] font-semibold tracking-tight">
                  {siteContent.experienceSection.awardsTitle}
                </div>
                <div className="mt-4 flex flex-col">
                  {siteContent.awards.map((a) => (
                    <div
                      key={`${a.year}-${a.title}`}
                      className="flex items-start justify-between gap-3 border-t border-[color:color-mix(in_srgb,var(--border)_70%,transparent)] py-3 first:border-t-0 first:pt-0"
                    >
                      <div className="flex flex-col gap-0.5">
                        <div className="text-[13.5px]">{a.title}</div>
                        {a.note ? (
                          <div className="text-[11.5px] text-[color:var(--muted)]">
                            {a.note}
                          </div>
                        ) : null}
                      </div>
                      <div className="text-[11.5px] font-mono text-[color:var(--muted)]">
                        {a.year}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {hasTalks ? (
              <div className="card p-6">
                <div className="text-[13px] font-semibold tracking-tight">
                  {siteContent.experienceSection.talksTitle}
                </div>
                <div className="mt-4 flex flex-col">
                  {siteContent.talks.map((t) => (
                    <div
                      key={`${t.year}-${t.title}`}
                      className="flex items-start justify-between gap-3 border-t border-[color:color-mix(in_srgb,var(--border)_70%,transparent)] py-3 first:border-t-0 first:pt-0"
                    >
                      <div className="flex flex-col gap-0.5">
                        <div className="text-[13.5px]">{t.title}</div>
                        {t.note ? (
                          <div className="text-[11.5px] text-[color:var(--muted)]">
                            {t.note}
                          </div>
                        ) : null}
                        {t.link ? (
                          <a
                            className="mt-0.5 text-[11.5px] text-[color:var(--accent)]"
                            href={t.link}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Slides / Video
                          </a>
                        ) : null}
                      </div>
                      <div className="text-[11.5px] font-mono text-[color:var(--muted)]">
                        {t.year}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
