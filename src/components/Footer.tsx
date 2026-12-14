import { ArrowUp, ArrowUpRight } from "lucide-react";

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

  return (
    <footer className="section border-t border-[color:color-mix(in_srgb,var(--border)_72%,transparent)]">
      <div className="container py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-[13.5px] font-semibold tracking-tight">
              {siteContent.profile.name}
            </div>
            <div className="mt-1.5 max-w-md text-[12.5px] leading-6 text-[color:var(--muted)]">
              {siteContent.footer.description}
            </div>
            <div className="mt-3 text-[10.5px] uppercase tracking-[0.16em] text-[color:var(--muted)]">
              © {YEAR} · 最后更新 {BUILD_DATE} · 版本 {ver}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {zhihu ? (
              <a
                className="button"
                href={zhihu}
                target="_blank"
                rel="noreferrer"
              >
                <ArrowUpRight size={14} />
                <span>知乎</span>
              </a>
            ) : null}
            {bilibili ? (
              <a
                className="button"
                href={bilibili}
                target="_blank"
                rel="noreferrer"
              >
                <ArrowUpRight size={14} />
                <span>B 站</span>
              </a>
            ) : null}
            {gitee ? (
              <a
                className="button"
                href={gitee}
                target="_blank"
                rel="noreferrer"
              >
                <ArrowUpRight size={14} />
                <span>Gitee</span>
              </a>
            ) : null}
            <a
              className="button"
              href={siteContent.footer.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              <span>Source</span>
            </a>
            <a className="button" href="#home">
              <ArrowUp size={14} />
              <span>回到顶部</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
