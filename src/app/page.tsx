import { SiteNav } from "@/components/home/site-nav";
import { Hero } from "@/components/home/hero";
import { Demo } from "@/components/home/demo";
import { Story } from "@/components/home/story";
import { Features } from "@/components/home/features";
import { Closing } from "@/components/home/closing";
import { SmoothScroll } from "@/components/home/smooth-scroll";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <SiteNav />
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
