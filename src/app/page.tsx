import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { HomeSections } from "@/components/HomeSections";
import { TopNav } from "@/components/TopNav";
import { getSiteContentSafe } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const siteContent = (await getSiteContentSafe()).content;
  const title = siteContent.profile.name;
  const description =
    siteContent.profile.tagline || siteContent.hero.description;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: "/og.svg" }],
    },
  };
}

export default async function Home() {
  const siteContentRecord = await getSiteContentSafe();
  const siteContent = siteContentRecord.content;

  return (
    <div className="appShell flex min-h-[100svh] flex-col">
      <TopNav siteContent={siteContent} />
      <main className="flex-1">
        <HomeSections siteContent={siteContent} />
      </main>
      <Footer siteContent={siteContent} />
    </div>
  );
}
