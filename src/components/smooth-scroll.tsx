"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    const setup = () => {
      dispose();
      if (reduced.matches) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        syncTouch: false,
        prevent: (node) =>
          !!node.closest('[role="dialog"], [data-lenis-prevent]'),
      });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      const sync = () => {
        const locked =
          !!document.querySelector(".preloader") ||
          getComputedStyle(document.documentElement).overflow === "hidden" ||
          getComputedStyle(document.body).overflow === "hidden";
        if (locked) lenis.stop();
        else if (lenis.isStopped) {
          lenis.start();
          lenis.resize();
          ScrollTrigger.refresh();
        }
      };
      const observer = new MutationObserver(sync);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["style"],
      });
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["style"],
        childList: true,
        subtree: false,
      });
      sync();
      dispose = () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    };
    setup();
    reduced.addEventListener("change", setup);
    return () => {
      reduced.removeEventListener("change", setup);
      dispose();
    };
  }, [pathname]);
  return null;
}
