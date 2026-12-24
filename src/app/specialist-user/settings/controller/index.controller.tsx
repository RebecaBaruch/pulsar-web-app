"use client";

import React from "react";
import SettingsView from "../view/index.view";
import { useSettingsController } from "../hooks/useSettingsController";
import { Skeleton } from "@/components/Skeleton";

export default function SettingsController() {
  const {
    activeTab,
    setActiveTab,
    profileData,
    profileDetailsData,
    loading,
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