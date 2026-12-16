import { ArrowUp } from "lucide-react";

import { shortVersion } from "@/app/version";
import type { SiteContent } from "@/lib/site-content";

const YEAR = new Date().getFullYear();
const BUILD_DATE = new Date().toISOString().slice(0, 10);

export function Footer({ siteContent }: { siteContent: SiteContent }) {
  const ver = shortVersion() || "dev";
  const zhihu = siteContent.socials.find((x) => x.label === "知乎")?.href;
  const bilibili = siteContent.socials.find(
    (x) => x.label === "Bilibili"
  )?.href;
  const gitee = siteContent.socials.find((x) => x.label === "Gitee")?.href;

  const links = [
    { label: "知乎", href: zhihu },
    { label: "B 站", href: bilibili },
    { label: "Gitee", href: gitee },
    { label: "Source", href: siteContent.footer.sourceUrl },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  return (
    <footer className="border-t border-[color:var(--border)]">
      <div className="container py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="text-[13px] font-semibold tracking-tight">
              {siteContent.profile.name}
            </div>
            <div className="mt-1.5 max-w-md text-[12.5px] leading-6 text-[color:var(--muted)]">
              {siteContent.footer.description}
            </div>
            <div className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--faint)]">
              © {YEAR} · 最后更新 {BUILD_DATE} · 版本 {ver}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
            {links.map((item) => (
              <a
                key={item.label}
                className="text-[color:var(--muted)] underline-offset-4 transition-colors hover:text-[color:var(--text)] hover:underline"
                href={item.href}
                target="_blank"
                rel="noreferrer"
              >
                {item.label}
              </a>
            ))}
            <a
              className="inline-flex items-center gap-1 text-[color:var(--muted)] underline-offset-4 transition-colors hover:text-[color:var(--text)] hover:underline"
              href="#home"
            >
              <ArrowUp size={13} />
              回到顶部
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
