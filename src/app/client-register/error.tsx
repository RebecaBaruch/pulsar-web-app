"use client";

import Tapume, { TAPUME_ERROR_DESCRIPTION, TapumePage } from "@/components/Tapume";

export default function ClientRegisterError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <TapumePage>
      <Tapume
        variant="error"
        size="page"
        title="Algo saiu do esperado"
        description={TAPUME_ERROR_DESCRIPTION}
        action={{ label: "Tentar novamente", onClick: reset }}
      />
    </TapumePage>
  );
}
