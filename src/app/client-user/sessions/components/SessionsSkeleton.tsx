import { Skeleton } from "@/components/Skeleton";

export default function SessionsSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Carregando sessões"
    >
      {[...Array(3)].map((_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-lg md:h-24" />
      ))}
    </div>
  );
}
