"use client";

import NoScheduledSessionBanner from "@/components/NoScheduledSessionBanner";
import { RoutesUrls } from "@/utils/enum/routes-url";
import React from "react";

export default function NoNextSessionBanner() {
  return (
    <NoScheduledSessionBanner
      size="compact"
      title="Nenhuma sessão agendada"
      description="Quando houver atendimentos, eles aparecem aqui."
      buttonText="Ver agenda"
      href={RoutesUrls.SPECIALIST_SCHEDULE}
    />
  );
}