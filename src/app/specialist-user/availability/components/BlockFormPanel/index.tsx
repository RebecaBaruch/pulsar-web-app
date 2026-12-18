import React, { useMemo } from "react";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import InputField from "@/components/InputField";
import SelectInput from "@/components/SelectInput";
import { DateRangePicker } from "../DateRangePicker";
import { CollapsibleSection } from "../CollapsibleSection";

interface BlockFormPanelProps {
  blockType: string;
  setBlockType: (value: string) => void;
  startDate: string;
  setStartDate: (value: string) => void;
  endDate: string;
  setEndDate: (value: string) => void;
  startTime?: string;
  setStartTime?: (value: string) => void;
  endTime?: string;
  setEndTime?: (value: string) => void;
  reason: string;
  setReason: (value: string) => void;
  onAddBlock: () => void;
  isCreatingBlock: boolean;
}

const blockTypeOptions = [
  { value: "Dia inteiro", label: "Dia inteiro" },
  { value: "Periodo", label: "Intervalo de datas" },
  { value: "Horario", label: "Horário" },
];

function isBlockFormValid(input: {
  blockType: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}): boolean {
  if (!input.blockType || !input.startDate) return false;
  if (input.blockType === "Periodo" && !input.endDate) return false;
  if (input.blockType === "Horario") {
    return Boolean(input.startTime && input.endTime && input.startTime < input.endTime);
  }
  return true;
}

export const BlockFormPanel: React.FC<BlockFormPanelProps> = ({
  blockType,
  setBlockType,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  startTime = "08:00",
  setStartTime,
  endTime = "18:00",
  setEndTime,
  reason,
  setReason,
  onAddBlock,
  isCreatingBlock,
}) => {
  const canSubmit = useMemo(
    () =>
      isBlockFormValid({
        blockType,
        startDate,
        endDate,
        startTime,
        endTime,
      }),
    [blockType, startDate, endDate, startTime, endTime],
  );

  const formActive = Boolean(blockType);

  return (
    <div
      className={`lg:col-span-6 flex flex-col p-4 border rounded-md bg-white gap-4 transition-[border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
        formActive
          ? "border-blue-200 shadow-sm shadow-blue-100/40"
          : "border-gray-200"
      } ${isCreatingBlock ? "opacity-90" : ""}`}
    >
      <SelectInput
        label="Tipo de bloqueio"
        placeholder="Selecione"
        options={blockTypeOptions}
        value={blockType}
        onChange={(val) =>
          setBlockType(Array.isArray(val) ? val[0] || "" : val)
        }
        width="full"
      />

      <CollapsibleSection show={Boolean(blockType)}>
        <div
          key={blockType}
          className="flex flex-col gap-3 animate-in fade-in duration-200 ease-out motion-reduce:animate-none"
        >
          {blockType === "Dia inteiro" && (
            <InputField
              label="Data do bloqueio"
              type="date"
              value={startDate}
              onChange={(val) => {
                setStartDate(val);
                setEndDate(val);
              }}
              skipTypeValidation
              className="w-full"
            />
          )}

          {blockType === "Periodo" && (
            <div className="flex flex-col">
              <span className="block text-xs font-medium mb-1.5 text-black">
                Intervalo de datas
              </span>
              <DateRangePicker
                startDate={startDate}
                endDate={endDate}
                onSelectRange={(start, end) => {
                  setStartDate(start);
                  setEndDate(end);
                }}
              />
            </div>
          )}

          {blockType === "Horario" && (
            <>
              <InputField
                label="Data"
                type="date"
                value={startDate}
                onChange={(val) => {
                  setStartDate(val);
                  setEndDate(val);
                }}
                skipTypeValidation
                className="w-full"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-xs font-medium mb-1.5 text-black">
                    Hora Início
                  </span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) =>
                      setStartTime && setStartTime(e.target.value)
                    }
                    disabled={isCreatingBlock}
                    className="w-full h-10 px-3 text-xs border border-gray-200 rounded bg-blue-lightest transition-all duration-200 ease-out focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium mb-1.5 text-black">
                    Hora Fim
                  </span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime && setEndTime(e.target.value)}
                    disabled={isCreatingBlock}
                    className="w-full h-10 px-3 text-xs border border-gray-200 rounded bg-blue-lightest transition-all duration-200 ease-out focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </CollapsibleSection>

      <InputField
        label="Motivo"
        placeholder="Ex: Férias, Compromisso pessoal"
        type="text"
        value={reason}
        onChange={setReason}
        className="w-full"
      />

      <div className="mt-1 flex justify-end">
        <PrimaryButton
          text={isCreatingBlock ? "Adicionando..." : "Adicionar bloqueio"}
          icon={isCreatingBlock ? undefined : faPlus}
          onClick={onAddBlock}
          color="blue"
          fullWidth={false}
          size="compact"
          isDisabled={!canSubmit}
          isLoading={isCreatingBlock}
        />
      </div>
    </div>
  );
};