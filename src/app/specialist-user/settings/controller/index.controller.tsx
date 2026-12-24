"use client";

import React from "react";
import SettingsView from "../view/index.view";
import { useSettingsController } from "../hooks/useSettingsController";
import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import { Skeleton } from "@/components/Skeleton";

export default function SettingsController() {
  const {
    activeTab,
    setActiveTab,
    profileData,
    profileDetailsData,
    loading,
    loadError,
    onRetry,
    onProfileSaved,
    onDetailsSaved,
  } = useSettingsController();

  if (loading) {
    return (
      <div
        className="flex w-full flex-col gap-6"
        aria-busy="true"
        aria-label="Carregando configurações"
      >
        <Skeleton className="h-8 w-48 rounded-md" />
        <div className="flex w-full flex-col gap-6 md:flex-row">
          <Skeleton className="h-40 w-full rounded-lg md:w-52" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex w-full flex-col gap-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            Configurações
          </h1>
          <p className="text-xs text-gray-500 md:text-sm">
            Gerencie as informações do seu perfil e conta.
          </p>
        </div>
        <Tapume
          variant="error"
          title="Não foi possível carregar suas configurações"
          description={TAPUME_ERROR_DESCRIPTION}
          action={{ label: "Tentar novamente", onClick: onRetry }}
        />
      </div>
    );
  }

  return (
    <SettingsView
      activeTab={activeTab}
      onTabChange={setActiveTab}
      profileData={profileData}
      profileDetailsData={profileDetailsData}
      onProfileSaved={onProfileSaved}
      onDetailsSaved={onDetailsSaved}
    />
  );
}