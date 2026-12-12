import Image from "next/image";

interface ProductVisualProps {
  src: string;
  alt: string;
  /** True when the image already has a transparent background. */
  cutout?: boolean;
  sizes: string;
  priority?: boolean;
  /** Draw a soft contact shadow under the product. */
  shadow?: boolean;
}

/**
 * Shows a product photo with no card around it. Photos shot on a white or
 * light background are blended into the page (multiply), so the white
 * disappears and the bottle looks cut out — no manual editing needed.
 * Must be placed on a light background.
 */
export default function ProductVisual({
  src,
  alt,
  cutout = false,
  sizes,
  priority = false,
  shadow = true,
}: ProductVisualProps) {
  return (
    <>
      {shadow ? (
        <div className="pointer-events-none absolute bottom-[2%] left-1/2 h-[6%] w-[55%] -translate-x-1/2 rounded-[50%] bg-black/25 blur-xl" />
      ) : null}
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        draggable={false}
        className={`object-contain ${cutout ? "drop-shadow-[0_25px_25px_rgba(0,0,0,0.18)]" : "mix-blend-multiply"}`}
      />
    </>
  );
}
