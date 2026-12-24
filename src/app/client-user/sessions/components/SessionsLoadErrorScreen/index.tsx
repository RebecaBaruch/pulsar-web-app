"use client";

import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import React from "react";

type SessionsLoadErrorScreenProps = {
  onRetry?: () => void;
  detail?: string;
};

export default function SessionsLoadErrorScreen({
  onRetry,
  detail,
}: SessionsLoadErrorScreenProps) {
  return (
    <Tapume
      variant="error"
      title="Não foi possível carregar suas sessões agora"
      description={detail ?? TAPUME_ERROR_DESCRIPTION}
      action={
        onRetry
          ? { label: "Tentar novamente", onClick: onRetry }
          : undefined
      }
    />
  );
}
