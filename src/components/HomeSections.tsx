"use client";

import type { SiteContent } from "@/lib/site-content";

import { ContributionGraphs } from "@/components/ContributionGraphs";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";

interface HomeSectionsProps {
  siteContent: SiteContent;
}

export function HomeSections({ siteContent }: HomeSectionsProps) {
  return (
    <>
      <Hero siteContent={siteContent} />
      <Projects siteContent={siteContent} />
      <Experience siteContent={siteContent} />
      <ContributionGraphs />
    </>
  );
}
