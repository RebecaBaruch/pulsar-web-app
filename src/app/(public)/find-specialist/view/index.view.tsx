"use client";

import React from "react";
import SpecialistCard from "../components/SpecialistCard";
import FindSpecialistSkeleton from "../components/FindSpecialistSkeleton";
import FiltersHeader from "../components/FiltersHeader";
import PrimaryButton from "@/components/Buttons/PrimaryButton";

type FindSpecialistViewProps = {
  loading: boolean;
  loadError?: boolean;
  onRetry?: () => void;
  specialists: any[];
  filters: { specialties: string[]; sort: string };
  setFilters: React.Dispatch<
    React.SetStateAction<{ specialties: string[]; sort: string }>
  >;
};

export default function FindSpecialistView({
  loading,
  loadError = false,
  onRetry,
  specialists,
  filters,
  setFilters,
}: FindSpecialistViewProps) {
  return (
    <>
      {loading ? (
        <FindSpecialistSkeleton />
      ) : loadError ? (
        <section className="flex min-h-screen w-full items-start justify-center pt-8">
          <div className="mx-auto max-w-lg rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
            <p className="font-medium text-gray-darkest">
              Não foi possível carregar os especialistas
            </p>
            <p className="mt-2 text-sm text-gray-600">
              Tente novamente em instantes.
            </p>
            {onRetry ? (
              <div className="mt-4 flex justify-center">
                <PrimaryButton text="Tentar novamente" onClick={onRetry} />
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="flex w-full overflow-x-hidden min-h-screen justify-center items-start pt-8">
          <div className="flex flex-col gap-12 w-full max-w-[1150px] mx-auto">
            <div className="flex flex-col gap-4">
              <h1 className="w-full mx-auto text-xl lg:text-2xl text-black font-semibold">
                Encontre o profissional ideal para você
              </h1>

              <FiltersHeader
                expertsCount={specialists.length}
                filters={filters}
                setFilters={setFilters}
              />
            </div>

            <div className="w-full mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {specialists.length > 0 ? (
                specialists.map((s) => (
                  <SpecialistCard key={s.id} {...s} />
                ))
              ) : (
                <p className="text-gray-500 col-span-full text-center">
                  Nenhum especialista encontrado com os filtros selecionados.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
