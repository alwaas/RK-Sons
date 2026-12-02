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
      className={`inline-flex min-w-0 items-center gap-2 sm:gap-2.5 group focus-visible:rounded-lg ${className}`}
      aria-label="R K & Sons Home"
    >
      <span className="relative flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-gold-500/60 bg-maroon-700 text-ivory-50 shadow-sm transition-transform group-hover:scale-[1.03]">
        <svg
          viewBox="0 0 40 40"
          className="h-5 w-5 sm:h-6 sm:w-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle
            cx="20"
            cy="20"
            r="17"
            stroke="#E5C76B"
            strokeWidth="1.2"
            strokeOpacity="0.85"
          />
          <text
            x="20"
            y="24.5"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontSize="13.5"
            fontWeight="700"
            letterSpacing="0.8"
            fill="#FAF7F2"
          >
            RK
          </text>
        </svg>
      </span>
      {!compact && (
        <span className="flex min-w-0 flex-col leading-none">
          <span className="whitespace-nowrap font-serif text-[15px] sm:text-2xl font-bold tracking-wide text-maroon-800 dark:text-gold-300">
            R K &amp; SONS
          </span>
          <span className="mt-0.5 hidden sm:block whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-500 dark:text-ink-300">
            Heritage Indian Textiles
          </span>
        </span>
      )}
    </Link>
  );
}
