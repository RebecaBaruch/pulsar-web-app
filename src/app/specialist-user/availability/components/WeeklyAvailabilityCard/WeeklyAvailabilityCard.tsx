import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faPlus,
  faTrashCan,
  faMoon,
} from "@fortawesome/free-solid-svg-icons";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SecondaryButton from "@/components/Buttons/SecondaryButton";
import { DayAvailability, TimeRange } from "../../types";
import { timeRangeIsSaveable } from "../../timeRangeValidation";

interface WeeklyAvailabilityCardProps {
  days: DayAvailability[];
  savingRangeId: string | null;
  onToggleDay: (index: number) => void;
  onToggleAccordion: (index: number) => void;
  onAddRange: (index: number) => void;
  onBeginEditRange: (dayIndex: number, rangeId: string) => void;
  onCancelRangeChanges: (dayIndex: number, rangeId: string) => void;
  onSaveRange: (dayIndex: number, rangeId: string) => void;
  onRemoveRange: (dayIndex: number, rangeId: string) => void;
  onTimeChange: (
    dayIndex: number,
    rangeId: string,
    field: "start" | "end",
    value: string,
  ) => void;
}

function CollapsiblePanel({
  open,
  children,
}: {
  open: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

function RangeActions({
  isPending,
  canSave,
  isSaving,
  showDelete,
  onCancel,
  onSave,
  onRemove,
}: {
  isPending: boolean;
  canSave: boolean;
  isSaving: boolean;
  showDelete: boolean;
  onCancel: () => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="relative min-h-[42px] pt-1">
      <div
        className={`ml-auto flex w-full flex-row flex-wrap items-center justify-end gap-2 transition-all duration-200 ease-out motion-reduce:transition-none ${
          isPending
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-1 opacity-0"
        }`}
        aria-hidden={!isPending}
      >
        <SecondaryButton
          type="button"
          text="Cancelar"
          onClick={onCancel}
          fullWidth={false}
          size="compact"
          isDisabled={isSaving}
        />
        <PrimaryButton
          type="button"
          text={isSaving ? "Salvando..." : "Salvar alteração"}
          onClick={onSave}
          isDisabled={!canSave}
          isLoading={isSaving}
          fullWidth={false}
          size="compact"
        />
      </div>

      <div
        className={`absolute inset-x-0 top-1 flex justify-end transition-all duration-200 ease-out motion-reduce:transition-none ${
          !isPending && showDelete
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-1 opacity-0"
        }`}
        aria-hidden={isPending || !showDelete}
      >
        <button
          type="button"
          onClick={onRemove}
          className="flex items-center gap-1 text-rose-500 hover:text-rose-600 text-[10px] md:text-xs font-semibold cursor-pointer py-1 transition-colors duration-200"
        >
          <FontAwesomeIcon icon={faTrashCan} />
          Excluir horário
        </button>
      </div>
    </div>
  );
}

function TimeField({
  label,
  value,
  readOnly,
  highlighted,
  onFocus,
  onChange,
}: {
  label: string;
  value: string;
  readOnly: boolean;
  highlighted: boolean;
  onFocus: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <div
      className={`flex-1 flex items-center rounded-md border px-3 py-2 md:px-4 md:py-3 transition-all duration-200 ease-out motion-reduce:transition-none ${
        highlighted
          ? "border-blue-200 bg-blue-50/50 ring-2 ring-blue-100"
          : readOnly
            ? "border-gray-100 bg-gray-50/60 opacity-60"
            : "border-gray-100 bg-gray-50 hover:border-gray-200 focus-within:border-blue-200 focus-within:ring-2 focus-within:ring-blue-100"
      }`}
    >
      <span className="text-gray-400 text-xs w-10 md:w-12">{label}</span>
      <input
        type="time"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        className="w-full text-right bg-transparent text-gray-700 font-semibold focus:outline-none text-xs transition-opacity duration-200"
      />
    </div>
  );
}

function DayRangeRow({
  dayIndex,
  day,
  range,
  hasPendingRange,
  savingRangeId,
  onBeginEditRange,
  onTimeChange,
  onCancelRangeChanges,
  onSaveRange,
  onRemoveRange,
}: {
  dayIndex: number;
  day: DayAvailability;
  range: TimeRange;
  hasPendingRange: boolean;
  savingRangeId: string | null;
  onBeginEditRange: (dayIndex: number, rangeId: string) => void;
  onTimeChange: WeeklyAvailabilityCardProps["onTimeChange"];
  onCancelRangeChanges: WeeklyAvailabilityCardProps["onCancelRangeChanges"];
  onSaveRange: WeeklyAvailabilityCardProps["onSaveRange"];
  onRemoveRange: WeeklyAvailabilityCardProps["onRemoveRange"];
}) {
  const isPending = Boolean(range.isDraft || range.isEditing);
  const isReadOnly = hasPendingRange && !isPending;
  const baseline =
    range.isEditing && range.savedStart != null && range.savedEnd != null
      ? { start: range.savedStart, end: range.savedEnd }
      : undefined;
  const canSave = timeRangeIsSaveable(
    day.ranges,
    range.id,
    range.start,
    range.end,
    baseline,
  );
  const savedCount = day.ranges.filter((r) => !r.isDraft).length;

  return (
    <div
      className={`flex flex-col gap-1.5 transition-all duration-300 ease-out motion-reduce:transition-none ${
        range.isDraft ? "animate-in fade-in slide-in-from-top-2 duration-300" : ""
      }`}
    >
      <div className="flex items-center gap-2 md:gap-3">
        <TimeField
          label="Início"
          value={range.start}
          readOnly={isReadOnly}
          highlighted={isPending}
          onFocus={() => !range.isDraft && onBeginEditRange(dayIndex, range.id)}
          onChange={(value) => onTimeChange(dayIndex, range.id, "start", value)}
        />

        <span className="text-gray-400 text-xs md:text-sm font-semibold transition-opacity duration-200">
          →
        </span>

        <TimeField
          label="Fim"
          value={range.end}
          readOnly={isReadOnly}
          highlighted={isPending}
          onFocus={() => !range.isDraft && onBeginEditRange(dayIndex, range.id)}
          onChange={(value) => onTimeChange(dayIndex, range.id, "end", value)}
        />
      </div>

      <RangeActions
        isPending={isPending}
        canSave={canSave}
        isSaving={savingRangeId === range.id}
        showDelete={savedCount > 1}
        onCancel={() => onCancelRangeChanges(dayIndex, range.id)}
        onSave={() => onSaveRange(dayIndex, range.id)}
        onRemove={() => onRemoveRange(dayIndex, range.id)}
      />
    </div>
  );
}

export const WeeklyAvailabilityCard: React.FC<WeeklyAvailabilityCardProps> = ({
  days,
  savingRangeId,
  onToggleDay,
  onToggleAccordion,
  onAddRange,
  onBeginEditRange,
  onCancelRangeChanges,
  onSaveRange,
  onRemoveRange,
  onTimeChange,
}) => {
  return (
    <div className="flex flex-col gap-6 w-full">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">
          Disponibilidade semanal
        </h2>
        <p className="mt-1 text-xs text-gray-400 leading-relaxed max-w-2xl">
          Cadastre os períodos de atendimento de cada dia (ex.: 08h–12h e 13h–17h,
          com pausa no almoço). Agendamentos só ocorrem nessas faixas.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:gap-4">
        {days.map((day, dayIndex) => {
          const hasPendingRange = day.ranges.some(
            (range) => range.isDraft || range.isEditing,
          );

          return (
            <div
              key={day.dayName}
              className={`rounded-md border bg-white overflow-hidden transition-[border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
                hasPendingRange
                  ? "border-blue-200 shadow-sm shadow-blue-100/50"
                  : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between p-3 bg-white">
                <div className="flex items-center gap-3 md:gap-4">
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={day.enabled}
                      onChange={() => onToggleDay(dayIndex)}
                      className="sr-only peer"
                    />
                    <div className="w-7 h-4 md:w-9 md:h-5 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-300 peer-focus-visible:ring-offset-1 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:h-3 after:w-3 md:after:h-4 md:after:w-4 after:rounded-full after:bg-white after:transition-transform after:duration-300 after:ease-out peer-checked:after:translate-x-full motion-reduce:after:transition-none" />
                  </label>

                  <span className="font-semibold text-gray-800 text-sm transition-colors duration-200">
                    {day.dayName}
                  </span>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                      !day.enabled
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gray-50 border border-gray-100 text-gray-500 text-[11px] md:text-xs font-semibold">
                        <FontAwesomeIcon
                          icon={faMoon}
                          className="text-gray-400 text-xs"
                        />
                        Indisponível
                      </div>
                    </div>
                  </div>
                </div>

                {day.enabled && (
                  <button
                    type="button"
                    onClick={() => onToggleAccordion(dayIndex)}
                    className="text-gray-400 hover:text-gray-600 transition-colors duration-200 cursor-pointer rounded-md p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                    aria-expanded={day.isOpen}
                  >
                    <FontAwesomeIcon
                      icon={faChevronDown}
                      className={`transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        day.isOpen ? "rotate-180" : "rotate-0"
                      }`}
                    />
                  </button>
                )}
              </div>

              {day.enabled && (
                <CollapsiblePanel open={day.isOpen}>
                  <div className="px-4 pb-5 pt-1 md:px-5 md:pb-6 md:pt-2 bg-white border-t border-gray-50 flex flex-col gap-4">
                    <div className="flex flex-col gap-4">
                      {day.ranges.map((range) => (
                        <DayRangeRow
                          key={range.id}
                          dayIndex={dayIndex}
                          day={day}
                          range={range}
                          hasPendingRange={hasPendingRange}
                          savingRangeId={savingRangeId}
                          onBeginEditRange={onBeginEditRange}
                          onTimeChange={onTimeChange}
                          onCancelRangeChanges={onCancelRangeChanges}
                          onSaveRange={onSaveRange}
                          onRemoveRange={onRemoveRange}
                        />
                      ))}
                    </div>

                    <div className="pt-2 border-t border-dashed border-gray-100">
                      <button
                        type="button"
                        onClick={() => onAddRange(dayIndex)}
                        disabled={hasPendingRange}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-xs font-semibold cursor-pointer transition-all duration-200 ease-out disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-blue-600 active:scale-[0.98] motion-reduce:active:scale-100"
                      >
                        <FontAwesomeIcon icon={faPlus} />
                        Adicionar horário
                      </button>
                    </div>
                  </div>
                </CollapsiblePanel>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};