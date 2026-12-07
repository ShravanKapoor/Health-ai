import { SiteNav } from "@/components/home/site-nav";
import { Hero } from "@/components/home/hero";
import { Demo } from "@/components/home/demo";
import { Story } from "@/components/home/story";
import { Features } from "@/components/home/features";
import { Closing } from "@/components/home/closing";
import { SmoothScroll } from "@/components/home/smooth-scroll";

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  return (
    <>
      <SmoothScroll />
      <SiteNav />
      {deleted === "1" && <p className="glass notice-bar" role="status">Your account and all of its data have been deleted. Thanks for trying Health.AI.</p>}
      <main>
        <Hero />
        <Demo />
        <Story />
        <Features />
      </main>
      <Closing />
    </>
  );
}
