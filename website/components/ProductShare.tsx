"use client";

import { useEffect, useState } from "react";

import { formatPrice } from "@/lib/format";
import { CONTACT_PHONE_DIGITS, SITE_NAME, SITE_URL } from "@/lib/site";

interface Props {
  name: string;
  path: string;
  price: number;
  category?: string;
  variant?: string | null;
  sizes?: { size: string; stock: number; price?: number | null }[] | null;
}

const icon = "h-5 w-5 fill-current";

export default function ProductShare({ name, path, price, category, variant, sizes }: Props) {
  const [url, setUrl] = useState(`${SITE_URL}${path}`);
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${window.location.origin}${path}`), [path]);

  const options = (sizes ?? [])
    .filter((s) => s.stock > 0)
    .map((s) => `${s.size} – ${formatPrice(s.price ?? price)}`);

  const orderText = [
    `Assalam o Alaikum! I want to order from ${SITE_NAME}:`,
    "",
    `*Product:* ${name}`,
    category ? `*Category:* ${category}` : null,
    variant ? `*Variant:* ${variant}` : null,
    options.length > 0
      ? `*Options:* ${options.join(", ")}`
      : `*Price:* ${formatPrice(price)}`,
    `*Link:* ${url}`,
    "",
    "Please confirm availability and delivery. Thank you!",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const orderHref = `https://wa.me/${CONTACT_PHONE_DIGITS}?text=${encodeURIComponent(orderText)}`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(`${name} – ${SITE_NAME}`);

  const links = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, bg: "bg-[#1877f2]",
      svg: <path d="M14 8h3V4h-3c-2.8 0-4 1.7-4 4.3V10H7v4h3v8h4v-8h3l1-4h-4V8.6c0-.4.3-.6.6-.6Z" /> },
    { label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}`, bg: "bg-[#25d366]",
      svg: <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" /> },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, bg: "bg-stone-900",
      svg: <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /> },
    { label: "Pinterest", href: `https://pinterest.com/pin/create/button/?url=${u}&description=${t}`, bg: "bg-[#e60023]",
      svg: <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.8 0 1.2.6 1.2 1.4 0 .8-.5 2.1-.8 3.2-.2 1 .5 1.8 1.5 1.8 1.8 0 3.2-1.9 3.2-4.6 0-2.4-1.7-4.1-4.2-4.1-2.9 0-4.5 2.1-4.5 4.4 0 .9.3 1.8.8 2.3l.1.4-.3 1.1c0 .2-.2.2-.4.1-1.3-.6-2.1-2.5-2.1-4 0-3.3 2.4-6.3 6.9-6.3 3.6 0 6.4 2.6 6.4 6 0 3.6-2.3 6.5-5.4 6.5-1 0-2-.5-2.4-1.2l-.6 2.5c-.2.9-.9 2.1-1.3 2.8A10 10 0 1 0 12 2Z" /> },
  ];

  const copy = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="mt-6 space-y-6">
      <a
        href={orderHref}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 py-4 text-base font-semibold text-white transition-colors hover:bg-[#1ebe5a]"
      >
        <svg viewBox="0 0 24 24" className={icon} aria-hidden>{links[1].svg}</svg>
        Order on WhatsApp
      </a>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium tracking-[0.2em] text-stone-500 uppercase">Share</span>
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${l.label}`}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-white transition-transform hover:-translate-y-0.5 ${l.bg}`}
          >
            <svg viewBox="0 0 24 24" className={icon} aria-hidden>{l.svg}</svg>
          </a>
        ))}
        <button
          type="button"
          onClick={() => void copy()}
          aria-label="Copy link"
          className="flex h-10 items-center justify-center gap-2 rounded-full border border-stone-300 px-4 text-sm text-stone-700 transition-colors hover:border-stone-900"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden>
            <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
          </svg>
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
    </div>
  );
}
