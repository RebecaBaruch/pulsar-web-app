import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function SpecialistDetailsSkeleton() {
  return (
    <section
      className="flex min-h-screen w-full items-start justify-center pt-8"
      aria-busy="true"
      aria-label="Carregando especialista"
    >
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-12">
        <div className="flex w-full flex-col gap-8 md:flex-row md:gap-10">
          <div className="flex w-full min-w-0 flex-col gap-4 md:flex-2/5 lg:max-w-[380px]">
            <div className="flex items-start gap-4">
              <Skeleton className="h-20 w-20 shrink-0 rounded-md" />
              <div className="flex flex-1 flex-col gap-2 pt-1">
                <Skeleton className="h-5 w-2/3 rounded-md" />
                <Skeleton className="h-3 w-1/2 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-24 w-full rounded-md" />
            <Skeleton className="h-12 w-full rounded-md" />
          </div>

          <Skeleton className="h-80 w-full min-w-0 rounded-md md:flex-3/5" />
        </div>

        <div className="flex flex-col gap-4">
          <Skeleton className="h-5 w-40 rounded-md" />
          <div className="flex gap-4">
            <Skeleton className="h-32 w-full rounded-md" />
            <Skeleton className="hidden h-32 w-full rounded-md md:block" />
          </div>
        </div>

        <Skeleton className="h-28 w-full rounded-md" />
      </div>
    </section>
  );
}
