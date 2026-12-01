import React from "react";
import Link from "next/link";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className = "" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 group focus-visible:rounded-lg ${className}`}
      aria-label="R K & Sons Home"
    >
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-maroon-600 text-ivory-50 shadow-sm ring-1 ring-gold-500/50 transition-transform group-hover:scale-[1.03]">
        <svg
          viewBox="0 0 40 40"
          className="h-7 w-7"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="3"
            width="34"
            height="34"
            rx="8"
            stroke="#E5C76B"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <path
            d="M11 28V12H17.5C20.2 12 21.8 13.4 21.8 15.8C21.8 17.8 20.6 19.1 18.6 19.6L22.4 28H19.1L15.7 20.1H14V28H11ZM14 17.6H17.1C18.4 17.6 19 17 19 15.9C19 14.8 18.4 14.3 17.1 14.3H14V17.6Z"
            fill="#FAF7F2"
          />
          <path
            d="M24.2 12H27V19.1L31.4 12H34.5L29.6 19.6L34.7 28H31.4L27 20.7V28H24.2V12Z"
            fill="#E5C76B"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-maroon-700 dark:text-gold-300">
            R K &amp; Sons
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-ink-500 dark:text-ink-300">
            Tanda • Pure Fabrics
          </span>
        </span>
      )}
    </Link>
  );
}

