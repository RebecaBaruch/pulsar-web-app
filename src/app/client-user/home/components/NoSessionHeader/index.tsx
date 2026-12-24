"use client";

import NoScheduledSessionBanner from "@/components/NoScheduledSessionBanner";
import { RoutesUrls } from "@/utils/enum/routes-url";
import React from "react";

export default function NoSessionHeader() {
  return (
    <NoScheduledSessionBanner
      title="Nenhuma sessão agendada"
      description="Escolha um especialista e agende sua sessão."
      buttonText="Agendar sessão"
      href={RoutesUrls.FIND_SPECIALIST}
    />
  );
}