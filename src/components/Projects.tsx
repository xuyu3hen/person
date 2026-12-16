import { ArrowUpRight } from "lucide-react";

import type { SiteContent } from "@/lib/site-content";

import { SectionHeader } from "./SectionHeader";

function ProjectCard(props: {
  name: string;
  description: string;
  tech: string[];
  repoUrl: string;
  demoUrl?: string;
  featured?: boolean;
}) {
  return (
    <div className="card flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="text-[15.5px] font-semibold leading-6 tracking-[-0.01em]">
          {props.name}
        </div>
        {props.featured ? <span className="badge shrink-0">Featured</span> : null}
      </div>

      <p className="mt-3 text-[13.5px] leading-6 text-[color:var(--muted)]">
        {props.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {props.tech.map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap gap-2 border-t border-[color:var(--border)] pt-4">
        <a
          className="button"
          href={props.repoUrl}
          target="_blank"
          rel="noreferrer"
        >
          <ArrowUpRight size={14} />
          <span>Repo</span>
        </a>
        {props.demoUrl ? (
          <a
            className="button"
            href={props.demoUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ArrowUpRight size={14} />
            <span>Demo</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function Projects({ siteContent }: { siteContent: SiteContent }) {
  const projects = [...siteContent.projects].sort((a, b) => {
    const fa = a.featured ? 1 : 0;
    const fb = b.featured ? 1 : 0;
    return fb - fa;
  });

  return (
    <section id="projects" className="section sectionPad">
      <div className="container">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeader
            eyebrow="Projects"
            title="开源项目"
            description={siteContent.projectsSection.description}
          />
          <a
            className="button shrink-0"
            href={siteContent.socials.find((x) => x.label === "GitHub")?.href}
            target="_blank"
            rel="noreferrer"
          >
            <ArrowUpRight size={14} />
            <span>GitHub</span>
          </a>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <ProjectCard
              key={p.name}
              name={p.name}
              description={p.description}
              tech={p.tech}
              repoUrl={p.repoUrl}
              demoUrl={p.demoUrl}
              featured={p.featured}
            />
          ))}
        </div>

        <div className="mt-8 border-t border-[color:var(--border)] pt-4 text-[12px] text-[color:var(--muted)]">
          {siteContent.projectsSection.ctaText}
        </div>
      </div>
    </section>
  );
}
