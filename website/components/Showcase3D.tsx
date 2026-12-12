"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { formatPrice } from "@/lib/format";

import ProductVisual from "./ProductVisual";

export interface ShowcaseItem {
  slug: string;
  name: string;
  category: string;
  tagline?: string;
  price: number;
  hasVariants: boolean;
  imageUrl: string | null;
  cutout?: boolean;
}

/**
 * Full-screen, scroll-driven 3D carousel. The stage stays pinned while you
 * scroll; vertical scroll moves the products left → right along a curved 3D
 * track, and the centred product is brought forward and described.
 */
export default function Showcase3D({ items }: { items: ShowcaseItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [spacing, setSpacing] = useState(360);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      const w = window.innerWidth;
      setSpacing(w < 640 ? 230 : w < 1024 ? 380 : 520);
      onScroll();
    };
    onResize();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  if (items.length === 0) return null;

  const n = items.length;
  const position = progress * (n - 1);
  const activeIndex = Math.round(position);
  const active = items[activeIndex];

  return (
    <section
      ref={sectionRef}
      aria-label="Featured products"
      style={{ height: n > 1 ? `${n * 80 + 40}vh` : "100vh" }}
      className="relative"
    >
      <div className="sticky top-0 flex h-screen flex-col overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#ffffff_0%,#f3f1ec_55%,#e9e5dc_100%)]">
        <div className="relative z-[200] mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-24 lg:px-10">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-stone-900/10 bg-white/70 px-3 py-1 text-[11px] font-medium tracking-[0.2em] text-stone-600 uppercase backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-600" />
              100% natural
            </p>
            <h1 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-stone-900 md:text-xl">
              Pure goodness,{" "}
              <span className="font-serif font-normal italic">
                straight from nature.
              </span>
            </h1>
          </div>
          <p className="hidden text-right text-sm text-stone-500 md:block">
            Scroll to explore
            <br />
            <span className="font-medium text-stone-900 tabular-nums">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(n).padStart(2, "0")}
            </span>
          </p>
        </div>

        <div className="relative flex-1 [perspective:1600px]">
          <div className="absolute inset-0 [transform-style:preserve-3d]">
            {items.map((item, i) => {
              const d = i - position;
              const abs = Math.abs(d);
              if (abs > 3.2) return null;
              const x = -d * spacing; // items travel left → right as you scroll
              const rotate = Math.max(-55, Math.min(55, d * 35));
              const z = -abs * 280;
              const scale = 1 - Math.min(abs, 2) * 0.2;
              const opacity = Math.max(0, 1 - Math.max(0, abs - 1.4) * 0.8);
              return (
                <Link
                  key={item.slug}
                  href={`/products/${item.slug}`}
                  tabIndex={abs < 0.5 ? 0 : -1}
                  aria-hidden={abs >= 0.5}
                  className="absolute top-1/2 left-1/2 block h-[min(66vh,760px)] w-[min(60vh,680px)] max-w-[88vw] will-change-transform"
                  style={{
                    transform: `translate(-50%, -50%) translateX(${x}px) translateZ(${z}px) rotateY(${rotate}deg) scale(${scale})`,
                    opacity,
                    zIndex: 100 - Math.round(abs * 10),
                  }}
                >
                  {item.imageUrl ? (
                    <ProductVisual
                      src={item.imageUrl}
                      alt={item.name}
                      cutout={item.cutout}
                      sizes="(min-width: 1024px) 680px, 88vw"
                      priority={i < 3}
                    />
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="relative z-[200] mx-auto grid w-full max-w-7xl items-end gap-3 px-6 pb-6 md:grid-cols-[1fr_auto] lg:px-10">
          <div key={active.slug} className="fade-in">
            {active.category ? (
              <p className="text-xs font-medium tracking-[0.2em] text-lime-700 uppercase">
                {active.category}
              </p>
            ) : null}
            <h2 className="mt-1 max-w-xl text-lg font-semibold tracking-[-0.02em] text-stone-900 md:text-2xl">
              {active.name}
            </h2>
            {active.tagline ? (
              <p className="mt-1 text-stone-500">{active.tagline}</p>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xl font-semibold text-stone-900 tabular-nums">
              {active.hasVariants ? (
                <span className="mr-1 text-sm font-normal text-stone-500">
                  from
                </span>
              ) : null}
              {formatPrice(active.price)}
            </span>
            <Link
              href={`/products/${active.slug}`}
              className="group inline-flex items-center gap-2 rounded-full bg-stone-900 py-3 pr-3 pl-6 text-sm font-medium text-white transition-colors hover:bg-lime-800"
            >
              View product
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Link>
          </div>
          <div className="flex gap-1.5 md:col-span-2" aria-hidden>
            {items.map((item, i) => (
              <span
                key={item.slug}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  i <= activeIndex ? "bg-stone-900" : "bg-stone-900/10"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
