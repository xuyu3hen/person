import { ArrowUpRight, GitBranch, Github } from "lucide-react";

const links = [
  {
    label: "GitHub",
    href: "https://github.com/xuyu3hen",
    icon: Github,
  },
  {
    label: "Gitee",
    href: "https://gitee.com/xu-yuchen00",
    icon: GitBranch,
  },
];

export function ContributionGraphs() {
  return (
    <div className="container sectionPad">
      <div className="flex flex-wrap items-center justify-center gap-3 text-[13px] text-[color:var(--muted)]">
        <span>代码仓库</span>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--border)] px-3 py-1.5 transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)]"
            >
              <Icon size={14} />
              {item.label}
              <ArrowUpRight size={12} />
            </a>
          );
        })}
      </div>
    </div>
  );
}
