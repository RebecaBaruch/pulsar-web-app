import { Skeleton } from "@/components/Skeleton";
import React from "react";

const SLOT_PLACEHOLDER_COUNT = 8;

export default function TimeSlotsSkeleton() {
  return (
    <div
      className="w-full grid grid-cols-3 sm:grid-cols-4 md:grid-cols-2 gap-2"
      aria-busy="true"
      aria-label="Carregando horários disponíveis"
    >
      {Array.from({ length: SLOT_PLACEHOLDER_COUNT }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded-lg" />
      ))}
    </div>
  );
}