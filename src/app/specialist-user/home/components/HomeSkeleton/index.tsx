"use client";

import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function HomeSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-8"
      aria-busy="true"
      aria-label="Carregando início"
    >
      <Skeleton className="h-8 w-56 rounded-md" />
      <Skeleton className="h-40 w-full rounded-lg" />
      <div className="flex w-full flex-col gap-4 md:flex-row">
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    </div>
  );
}
