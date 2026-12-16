"use client";

import type { SiteContent } from "@/lib/site-content";

import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { ContributionGraphs } from "@/components/ContributionGraphs";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { TechStack } from "@/components/TechStack";
import { ParallaxSection } from "./ParallaxSection";

interface HomeSectionsProps {
  siteContent: SiteContent;
}

export function HomeSections({ siteContent }: HomeSectionsProps) {
  return (
    <>
      <Hero siteContent={siteContent} />
      <ParallaxSection offset={-8}>
        <About siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <TechStack siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <Projects siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <Experience siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <Contact siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <ContributionGraphs />
      </ParallaxSection>
    </>
  );
}
