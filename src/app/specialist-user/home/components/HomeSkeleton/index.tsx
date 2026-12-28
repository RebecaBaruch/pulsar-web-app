"use client";

import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function HomeSkeleton() {
  return (
    <div
      className="flex flex-col gap-3 xl:flex-row xl:items-stretch xl:gap-4"
      aria-busy="true"
      aria-label="Carregando início"
    >
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-[6.5rem] rounded-2xl sm:h-[7rem]" />
        <Skeleton className="h-48 rounded-lg" />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Skeleton className="h-56 rounded-lg" />
          <Skeleton className="h-56 rounded-lg" />
        </div>
      </div>
      <div className="hidden w-[17.5rem] shrink-0 flex-col gap-3 xl:flex">
        <Skeleton className="h-[14.5rem] shrink-0 rounded-lg" />
        <Skeleton className="min-h-0 flex-1 rounded-lg" />
      </div>
    </div>
  );
}