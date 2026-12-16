"use client";

import type { SiteContent } from "@/lib/site-content";

import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { ContributionGraphs } from "@/components/ContributionGraphs";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { TechStack } from "@/components/TechStack";

interface HomeSectionsProps {
  siteContent: SiteContent;
}

export function HomeSections({ siteContent }: HomeSectionsProps) {
  return (
    <>
      <Hero siteContent={siteContent} />
      <About siteContent={siteContent} />
      <TechStack siteContent={siteContent} />
      <Projects siteContent={siteContent} />
      <Experience siteContent={siteContent} />
      <Contact siteContent={siteContent} />
      <ContributionGraphs />
    </>
  );
}
