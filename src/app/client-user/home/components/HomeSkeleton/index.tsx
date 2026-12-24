import React from "react";
import { ClientPageShell } from "@/components/ClientPage";
import { Skeleton } from "@/components/Skeleton";

export default function HomeSkeleton() {
  return (
    <ClientPageShell width="wide" contentClassName="gap-12">
      <div
        className="flex w-full flex-col gap-3 md:gap-6"
        aria-busy="true"
        aria-label="Carregando início"
      >
        <Skeleton className="h-8 w-48 rounded-md" />
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-20 w-full rounded-lg" />
      </div>

      <div className="flex w-full flex-col gap-4">
        <Skeleton className="h-5 w-52 rounded-md" />
        <div className="flex w-full gap-4 overflow-hidden lg:grid lg:grid-cols-6 lg:gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton
              key={`home-specialty-skeleton-${index}`}
              className="h-[100px] w-[100px] shrink-0 rounded md:h-[108px] md:w-[108px] lg:h-[124px] lg:w-full"
            />
          ))}
        </div>
      </div>
    </ClientPageShell>
  );
}
