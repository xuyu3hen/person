"use client";

import type { SiteContent } from "@/lib/site-content";

import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { ContributionGraphs } from "@/components/ContributionGraphs";
import { Experience } from "@/components/Experience";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { Research } from "@/components/Research";
import { ParallaxSection } from "./ParallaxSection";

interface HomeSectionsProps {
  siteContent: SiteContent;
  todayPlans?: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    title: string;
    done: boolean;
  }[];
}

export function HomeSections({ siteContent, todayPlans }: HomeSectionsProps) {
  return (
    <>
      <Hero siteContent={siteContent} todayPlans={todayPlans} />
      <ParallaxSection offset={-8}>
        <About siteContent={siteContent} />
      </ParallaxSection>
      <ParallaxSection offset={-8}>
        <Research siteContent={siteContent} />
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
