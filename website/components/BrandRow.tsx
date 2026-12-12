"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface BrandRowProps {
  name: string;
  slug: string;
  logoUrl: string | null;
  children: ReactNode;
}

const ARROW_BASE =
  "absolute z-10 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-foreground shadow-sm backdrop-blur transition-opacity duration-200 focus-visible:opacity-100";

export default function BrandRow({
  name,
  slug,
  logoUrl,
  children,
}: BrandRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [arrowTop, setArrowTop] = useState(0);

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setHasOverflow(maxScroll > 1);
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft < maxScroll - 2);

    const firstCardImage = el.querySelector<HTMLElement>("[data-card-image]");
    if (firstCardImage) {
      const scrollerRect = el.getBoundingClientRect();
      const imageRect = firstCardImage.getBoundingClientRect();
      setArrowTop(
        imageRect.top - scrollerRect.top + imageRect.height / 2
      );
    }
  }, []);

  useEffect(() => {
    updateArrows();
    const el = scrollerRef.current;
    if (!el) return;

    window.addEventListener("resize", updateArrows);
    const observer = new ResizeObserver(updateArrows);
    observer.observe(el);

    return () => {
      window.removeEventListener("resize", updateArrows);
      observer.disconnect();
    };
  }, [updateArrows]);

  const scrollByPage = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth, behavior: "smooth" });
  };

  const arrowVisibility = (enabled: boolean) =>
    enabled
      ? "opacity-100 lg:opacity-0 lg:group-hover/row:opacity-100"
      : "opacity-30";

  const canScrollLeftEnabled = hasOverflow && canScrollLeft;
  const canScrollRightEnabled = hasOverflow && canScrollRight;

  return (
    <section className="group/row">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={`${name} logo`}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : null}
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {name}
            </h2>
          </div>
          <Link
            href={`/collections/${slug}`}
            className="shrink-0 text-sm font-medium text-neutral-500 underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            View all
          </Link>
        </div>
      </div>

      <div className="relative mx-auto mt-6 max-w-7xl">
        <div
          ref={scrollerRef}
          onScroll={updateArrows}
          className="flex gap-6 overflow-x-auto px-6 pb-3 [scrollbar-width:none] lg:gap-8 lg:px-8 [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>

        <button
          type="button"
          aria-label="Scroll left"
          disabled={!canScrollLeftEnabled}
          aria-disabled={!canScrollLeftEnabled}
          onClick={() => scrollByPage(-1)}
          style={{ top: arrowTop }}
          className={`${ARROW_BASE} ${arrowVisibility(canScrollLeftEnabled)} left-2 lg:left-3`}
        >
          <Chevron direction="left" />
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          disabled={!canScrollRightEnabled}
          aria-disabled={!canScrollRightEnabled}
          onClick={() => scrollByPage(1)}
          style={{ top: arrowTop }}
          className={`${ARROW_BASE} ${arrowVisibility(canScrollRightEnabled)} right-2 lg:right-3`}
        >
          <Chevron direction="right" />
        </button>
      </div>
    </section>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path
        d={direction === "left" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}