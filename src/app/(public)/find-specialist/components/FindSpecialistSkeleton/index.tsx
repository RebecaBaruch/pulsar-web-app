"use client";

import React from "react";
import { Skeleton } from "@/components/Skeleton";
import SpecialistCardSkeleton from "../SpecialistCard/Skeleton";

const DEFAULT_CARD_COUNT = 6;

type FindSpecialistSkeletonProps = {
  /** @deprecated use cardCount — kept for callers passing length */
  length?: number;
  cardCount?: number;
};

export default function FindSpecialistSkeleton({
  length,
  cardCount,
}: FindSpecialistSkeletonProps) {
  const resolvedCount = cardCount ?? length ?? DEFAULT_CARD_COUNT;
  const count = Math.max(resolvedCount, DEFAULT_CARD_COUNT);

  return (
    <section
      className="flex min-h-screen w-full items-start justify-center overflow-x-hidden pt-8"
      aria-busy="true"
      aria-label="Carregando especialistas"
    >
      <div className="mx-auto flex w-full max-w-[1150px] flex-col gap-12">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-[min(100%,22rem)] rounded-md" />

          <div className="flex w-full flex-col justify-between gap-4 md:flex-row md:items-center">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-10 w-full rounded-md md:w-80" />
          </div>
        </div>

        <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: count }).map((_, index) => (
            <SpecialistCardSkeleton key={`specialist-skeleton-${index}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
