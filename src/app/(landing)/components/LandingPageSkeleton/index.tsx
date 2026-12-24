import React from "react";
import { Skeleton } from "@/components/Skeleton";

export default function LandingPageSkeleton() {
  return (
    <div
      className="overflow-x-hidden bg-white"
      aria-busy="true"
      aria-label="Carregando"
    >
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 lg:px-16 lg:py-8">
        <Skeleton className="h-[70dvh] w-full rounded-lg" />
        <div className="mt-8 flex w-full flex-col gap-8 md:mt-16 md:flex-row md:gap-16">
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-80 w-full rounded-lg" />
        </div>
      </section>
    </div>
  );
}
