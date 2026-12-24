"use client";

import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useRouter } from "next/navigation";
import React from "react";

type BannerSize = "default" | "compact";

/** High-contrast mini illustration for brand-blue surfaces */
const DEFAULT_ILLUSTRATION = "/images/empty-schedule-on-blue.svg";

type NoScheduledSessionBannerProps = {
  title: string;
  description: string;
  buttonText: string;
  href?: string;
  illustrationSrc?: string;
  illustrationAlt?: string;
  size?: BannerSize;
  onScheduleClick?: () => void;
};

export default function NoScheduledSessionBanner({
  title,
  description,
  buttonText,
  href = RoutesUrls.FIND_SPECIALIST,
  illustrationSrc = DEFAULT_ILLUSTRATION,
  illustrationAlt = "",
  size = "default",
  onScheduleClick,
}: NoScheduledSessionBannerProps) {
  const router = useRouter();
  const headingId = React.useId();
  const isCompact = size === "compact";

  const handleButtonClick = () => {
    if (onScheduleClick) {
      onScheduleClick();
      return;
    }
    router.push(href);
  };

  return (
    <div
      className={`w-full rounded-xl bg-blue shadow-md shadow-blue/15 ${
        isCompact ? "px-4 py-3 md:px-5 md:py-4" : "px-4 py-4 md:px-6 md:py-5"
      }`}
      role="status"
      aria-labelledby={headingId}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:items-center md:gap-4">
          <img
            src={illustrationSrc}
            alt={illustrationAlt}
            aria-hidden={illustrationAlt === ""}
            className={`shrink-0 object-contain drop-shadow-sm ${
              isCompact
                ? "h-11 w-11 md:h-12 md:w-12"
                : "h-12 w-12 md:h-14 md:w-14"
            }`}
          />

          <div className="min-w-0">
            <h2
              id={headingId}
              className={
                isCompact
                  ? "text-xs font-semibold leading-snug text-white md:text-sm"
                  : "text-sm font-semibold leading-snug text-white md:text-base"
              }
            >
              {title}
            </h2>
            <p
              className={
                isCompact
                  ? "mt-0.5 text-[11px] leading-snug text-white/85 md:text-xs"
                  : "mt-0.5 text-xs leading-snug text-white/85 md:mt-1 md:text-sm"
              }
            >
              {description}
            </p>
          </div>
        </div>

        <div
          className={`w-full shrink-0 sm:w-auto ${
            isCompact ? "sm:min-w-[8.5rem]" : "sm:min-w-[10.5rem]"
          }`}
        >
          <PrimaryButton
            text={buttonText}
            color="white"
            size="sm"
            fullWidth
            onClick={handleButtonClick}
          />
        </div>
      </div>
    </div>
  );
}