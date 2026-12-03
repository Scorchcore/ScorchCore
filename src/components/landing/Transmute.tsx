"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import ForgeDemo from "./forge-demo/ForgeDemo";

type TransmuteProps = {
  onTransmute: () => void;
  demoStarted: boolean;
  onCloseDemo: () => void;
  disabled?: boolean;
  ariaLabel?: string;
};

const assets = {
  background: {
    src: "/assets/landing/background-transmute.webp",
    width: 1672,
    height: 941,
  },
  center: {
    src: "/assets/Forge-assets/ALTAR.png",
    width: 1536,
    height: 1024,
  },
  button: {
    src: "/assets/landing/buttom-transmute.webp",
    width: 1536,
    height: 1024,
  },
} as const;

export default function Transmute({
  onTransmute,
  demoStarted,
  onCloseDemo,
  disabled = false,
  ariaLabel = "Transmute",
}: TransmuteProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLDivElement>(null);
  const demoHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!demoStarted) return;
    const heading = demoHeadingRef.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [demoStarted]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    const background = backgroundRef.current;
    const center = centerRef.current;
    const action = actionRef.current;

    if (demoStarted || !section || !background || !center || !action) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set([background, center, action], {
          clearProps: "all",
          opacity: 1,
          y: 0,
          scale: 1,
        });
      });

      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(background, { opacity: 0.18, scale: 1.08 });
        gsap.set(center, { opacity: 0, y: -96, scale: 0.94 });
        gsap.set(action, { opacity: 0, y: -28, scale: 0.96 });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: "top 74%",
            end: "center 42%",
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        });

        timeline
          .to(
            background,
            { opacity: 1, scale: 1, duration: 0.62, ease: "none" },
            0,
          )
          .to(
            center,
            { opacity: 1, y: 0, scale: 1, duration: 0.58, ease: "power2.out" },
            0.18,
          )
          .to(
            action,
            { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power2.out" },
            0.54,
          );

        return () => timeline.kill();
      });
    }, section);

    return () => context.revert();
  }, [demoStarted]);

  return (
    <section
      id="forge-demo"
      ref={sectionRef}
      className="transmute-section alchemy-copy relative isolate overflow-hidden bg-deep-abyss text-white"
    >
      <div ref={backgroundRef} className="transmute-bg absolute inset-0 z-0">
        <Image
          src={assets.background.src}
          alt=""
          aria-hidden="true"
          fill
          sizes="100vw"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="transmute-stage relative z-2 mx-auto flex min-h-svh w-full max-w-4xl flex-col items-center justify-center px-5 py-20 md:px-8 md:py-24">
        {demoStarted ? (
          <div className="relative z-2 w-full">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2
                  ref={demoHeadingRef}
                  tabIndex={-1}
                  className="alchemy-heading-strong scroll-mt-24 text-2xl sm:text-3xl"
                >
                  Forge Simulation
                </h2>
                <p className="mt-1 text-sm text-cyan-50/85">
                  No wallet required · Simulation only
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseDemo}
                className="inline-flex min-h-11 items-center border border-cyan-100/30 bg-black/70 px-3 text-sm text-cyan-50 hover:border-ethereal-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ethereal-cyan"
              >
                Exit Simulation
              </button>
            </div>
            <ForgeDemo onExit={onCloseDemo} />
          </div>
        ) : (
          <>
            <div
              ref={centerRef}
              className="transmute-center relative mx-auto aspect-3/2 w-full max-w-2xl"
            >
              <Image
                src={assets.center.src}
                alt=""
                aria-hidden="true"
                fill
                sizes="(max-width: 767px) 92vw, 62vw"
                className="object-contain"
              />
            </div>

            <div ref={actionRef} className="transmute-action">
              <button
                type="button"
                id="altar-forge-trigger"
                className="transmute-button"
                aria-label={ariaLabel}
                disabled={disabled}
                onClick={onTransmute}
              >
                <Image
                  src={assets.button.src}
                  alt=""
                  aria-hidden="true"
                  width={assets.button.width}
                  height={assets.button.height}
                  sizes="(max-width: 767px) 72vw, 26vw"
                  className="h-auto w-full object-contain"
                />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
