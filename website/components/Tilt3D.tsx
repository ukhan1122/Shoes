"use client";

import { useRef, useState, type ReactNode } from "react";

/**
 * Wraps content in a 3D stage: tilts toward the pointer, and can be dragged
 * horizontally to spin the product around its vertical axis.
 */
export default function Tilt3D({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [spin, setSpin] = useState(0);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      ref={ref}
      className={`touch-pan-y select-none [perspective:1200px] ${dragging ? "cursor-grabbing" : "cursor-grab"} ${className}`}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        if (drag.current) {
          setSpin(drag.current.start + (e.clientX - drag.current.x) * 0.6);
          return;
        }
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        setTilt({ x: -py * 14, y: px * 18 });
      }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, start: spin };
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={() => {
        drag.current = null;
        setDragging(false);
        setSpin((s) => Math.round(s / 360) * 360);
      }}
      onPointerLeave={() => {
        if (!drag.current) setTilt({ x: 0, y: 0 });
      }}
    >
      <div
        className="h-full w-full [transform-style:preserve-3d]"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y + spin}deg)`,
          transition: dragging
            ? "none"
            : "transform 700ms cubic-bezier(.2,.8,.2,1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
