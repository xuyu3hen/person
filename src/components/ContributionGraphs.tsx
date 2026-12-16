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
    <div className="container pb-16">
      <div className="flex flex-wrap items-center justify-center gap-4 border-t border-[color:var(--border)] pt-6 text-[12px] text-[color:var(--muted)]">
        <span className="pageMeta">代码仓库</span>
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[color:var(--muted)] underline-offset-4 transition-colors hover:text-[color:var(--text)] hover:underline"
            >
              <Icon size={14} />
              {item.label}
              <ArrowUpRight size={11} />
            </a>
          );
        })}
      </div>
    </div>
  );
}
