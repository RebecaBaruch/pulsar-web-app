"use client";

import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";

export default function PublicError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex w-full flex-1 items-center justify-center py-16">
      <div className="w-full max-w-[560px]">
        <Tapume
          variant="error"
          size="page"
          title="Algo saiu do esperado"
          description={TAPUME_ERROR_DESCRIPTION}
          action={{ label: "Tentar novamente", onClick: reset }}
        />
      </div>
    </div>
  );
}
