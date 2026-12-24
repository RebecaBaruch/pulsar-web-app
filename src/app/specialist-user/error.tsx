"use client";

import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";

export default function SpecialistUserError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex w-full items-center justify-center py-16">
      <Tapume
        variant="error"
        size="page"
        title="Algo saiu do esperado"
        description={TAPUME_ERROR_DESCRIPTION}
        action={{ label: "Tentar novamente", onClick: reset }}
      />
    </div>
  );
}
