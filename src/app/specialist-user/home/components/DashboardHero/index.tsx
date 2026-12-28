"use client";

import React from "react";
import Image from "next/image";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendar } from "@fortawesome/free-solid-svg-icons";

const HERO_GRADIENT =
  "linear-gradient(to bottom right, #132b95 0%, #3852e7 50%, #25379c 100%)";

type DashboardHeroProps = {
  greeting: string;
  userFirstName: string;
};

function HeroWaveBackground() {
  return (
    <svg
    className="pointer-events-none absolute inset-0 h-full w-full"
    viewBox="0 0 800 200"
    preserveAspectRatio="none"
    aria-hidden
  >
    <path
      fill="white"
      fillOpacity={0.07}
      d="M0,120 C120,80 200,160 320,130 C440,100 520,40 640,90 C720,125 760,110 800,95 L800,200 L0,200 Z"
    />
    <path
      fill="white"
      fillOpacity={0.05}
      d="M0,145 C140,110 220,175 360,150 C500,125 580,85 800,120 L800,200 L0,200 Z"
    />
    <path
      fill="white"
      fillOpacity={0.04}
      d="M0,60 C180,20 280,100 420,70 C560,40 650,90 800,55 L800,0 L0,0 Z"
    />
    </svg>
  );
}

export default function DashboardHero({
  greeting,
  userFirstName,
}: DashboardHeroProps) {
  const now = React.useMemo(() => new Date(), []);

  const dateLabel = format(now, "d 'de' MMMM", { locale: ptBR });
  const timeLabel = format(now, "HH:mm");

  return (
    <header className="relative overflow-hidden rounded-2xl shadow-md shadow-blue/20">
      <div
        className="absolute inset-0 bg-gradient-to-br from-blue-dark via-blue to-blue-700"
        style={{ backgroundImage: HERO_GRADIENT }}
        aria-hidden
      />
      <HeroWaveBackground />

      <div className="relative z-10 flex flex-row items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 md:px-7">
        <div className="min-w-0 flex-1 pr-1 sm:max-w-[58%] md:max-w-[55%]">
          <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl md:leading-tight">
            {greeting}, {userFirstName}! 👋
          </h1>
          <p className="mt-1 text-xs leading-snug font-normal text-white/80 sm:text-sm">
            Confira como está sua agenda para hoje e os próximos dias.
          </p>
          <p
            className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm sm:mt-2.5 sm:px-3 sm:py-1.5 sm:text-[11px]"
            aria-label={`Data e hora: ${dateLabel}, ${timeLabel}`}
          >
            <FontAwesomeIcon
              icon={faCalendar}
              className="shrink-0 text-[0.7rem] text-white/95 md:text-xs"
              aria-hidden
            />
            <span className="truncate">
              {dateLabel} • {timeLabel}
            </span>
          </p>
        </div>

        <div
          className="pointer-events-none relative h-[4.75rem] w-[7.25rem] max-w-[34%] shrink-0 sm:h-[5.5rem] sm:w-[8.25rem] sm:max-w-[36%] md:h-[6.25rem] md:w-[9.25rem]"
          aria-hidden
        >
          <Image
            src="/images/specialist-dashboard-hero-heart.png"
            alt=""
            fill
            sizes="(max-width: 640px) 116px, 148px"
            className="object-contain object-center drop-shadow-[0_8px_20px_rgba(0,0,0,0.15)]"
            priority
          />
        </div>
      </div>
    </header>
  );
}