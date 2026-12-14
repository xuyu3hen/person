"use client";

import { ArrowUpRight, Globe } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";

import type { SiteContent } from "@/lib/site-content";
import { Starfield } from "./Starfield";
import { TodayPlansPanel } from "./TodayPlansPanel";
import { TypewriterCarousel } from "./TypewriterCarousel";

type TodayPlan = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  done: boolean;
};

export function Hero({
  siteContent,
  todayPlans,
}: {
  siteContent: SiteContent;
  todayPlans?: TodayPlan[];
}) {
  const github = siteContent.socials.find((x) => x.label === "GitHub")?.href;
  const scholar = siteContent.socials.find(
    (x) => x.label === "Google Scholar"
  )?.href;

  const { scrollY } = useScroll();
  // 背景随页面滚动产生小幅下移（视差纵深），区间限制在背景加高区域内不露边
  const bgY = useTransform(scrollY, [0, 800], ["-6%", "6%"]);

  return (
    <section id="home" className="section relative overflow-hidden">
      {/* Parallax 背景层：外层裁切，内层加高 125% 提供位移余量 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <motion.div
          style={{ y: bgY }}
          className="absolute inset-x-0 -top-[12%] h-[125%]"
        >
          <Starfield />
          <div className="heroGlow" />
        </motion.div>
      </div>

      <div className="container relative pt-14 pb-16 sm:pt-20 sm:pb-20 lg:pt-24 lg:pb-24">
        <div className="contentGrid grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <div className="card relative overflow-hidden p-6 sm:p-9 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--accent)_65%,transparent),transparent)]"
            />
            <div className="flex flex-col gap-7">
              <div className="flex items-center gap-3">
                <div className="sectionEyebrow">{siteContent.profile.title}</div>
                <div className="h-px flex-1 bg-[color:color-mix(in_srgb,var(--border)_80%,transparent)]" />
              </div>

              <div className="flex flex-col gap-4">
                <h1 className="heroTitle flex items-center gap-3 text-[clamp(2.6rem,6vw,4.4rem)] font-semibold leading-[1.02] tracking-tight">
                  {siteContent.profile.name}
                  <Globe
                    size={26}
                    className="animate-[spin_20s_linear_infinite] text-[color:var(--accent)]"
                  />
                </h1>
                <p className="max-w-2xl text-[16px] leading-7 text-[color:color-mix(in_srgb,var(--text)_86%,var(--muted))]">
                  {siteContent.hero.description}
                </p>
              </div>

              <div className="border-t border-[color:color-mix(in_srgb,var(--border)_80%,transparent)] pt-5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[color:var(--muted)]">
                  {siteContent.hero.badgeLabel}
                </div>
                <p className="mt-2 min-h-[28px] max-w-2xl text-[15px] leading-7 text-[color:var(--muted)]">
                  <TypewriterCarousel texts={siteContent.hero.carouselTexts} />
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {github ? (
                  <a
                    className="button buttonPrimary"
                    href={github}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ArrowUpRight size={16} />
                    <span>GitHub</span>
                  </a>
                ) : null}
                {scholar ? (
                  <a
                    className="button"
                    href={scholar}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ArrowUpRight size={16} />
                    <span>Scholar</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <TodayPlansPanel plans={todayPlans} />
        </div>
      </div>
    </section>
  );
}
