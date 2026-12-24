import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrashCan,
  faCalendarDays,
  faClock,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { BlockedDate } from "../../hooks/useSpecificBlocks";
import { formatDateFriendly } from "@/utils/dateUtils";
import { CollapsibleSection } from "../CollapsibleSection";
import Tapume from "@/components/Tapume";

interface BlockedListPanelProps {
  blockedList: BlockedDate[];
  onRemoveBlock: (id: string) => void;
  removingBlockId: string | null;
}

export const BlockedListPanel: React.FC<BlockedListPanelProps> = ({
  blockedList,
  onRemoveBlock,
  removingBlockId,
}) => {
  const isRemoving = removingBlockId != null;

  return (
    <div className="lg:col-span-6 flex flex-col border border-gray-200 rounded-md bg-white overflow-hidden min-h-[300px] transition-[border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none">
      <div className="p-4 border-b border-gray-100 bg-gray-50/50">
        <h3 className="text-sm font-semibold text-gray-800">
          Datas bloqueadas
        </h3>
      </div>

      <div className="flex-1 p-4 flex flex-col gap-3 max-h-[360px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200">
        <CollapsibleSection show={blockedList.length > 0}>
          <div className="flex flex-col gap-3">
            {blockedList.map((item) => {
              const itemRemoving = removingBlockId === item.id;

              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-3 border rounded-md bg-white shadow-sm gap-4 transition-all duration-300 ease-out motion-reduce:transition-none animate-in fade-in slide-in-from-top-2 duration-300 ${
                    itemRemoving
                      ? "border-rose-100 opacity-70 scale-[0.99]"
                      : "border-gray-100 hover:border-gray-200 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-500 flex-shrink-0 transition-colors duration-200">
                      <FontAwesomeIcon
                        icon={item.startTime ? faClock : faCalendarDays}
                        className="text-lg"
                      />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-gray-800 whitespace-nowrap">
                          {formatDateFriendly(item.startDate)}
                        </span>
                        {item.startDate !== item.endDate && item.endDate && (
                          <span className="text-xs text-gray-500 whitespace-nowrap">
                            até {formatDateFriendly(item.endDate)}
                          </span>
                        )}
                        <span className="text-[10px] text-gray-400">•</span>
                        <span className="text-xs text-gray-500 font-medium whitespace-nowrap">
                          {item.startTime
                            ? `${item.startTime} - ${item.endTime}`
                            : item.startDate === item.endDate
                              ? "Dia inteiro"
                              : "Período"}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 font-medium mt-0.5 truncate max-w-[220px] lg:max-w-[300px]">
                        {item.reason}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveBlock(item.id)}
                    disabled={isRemoving}
                    className="p-2 text-slate-400 hover:text-rose-500 transition-all duration-200 cursor-pointer flex-shrink-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-busy={itemRemoving}
                    aria-label="Remover bloqueio"
                  >
                    <FontAwesomeIcon
                      icon={itemRemoving ? faSpinner : faTrashCan}
                      spin={itemRemoving}
                      className="text-sm motion-reduce:animate-none"
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </CollapsibleSection>

        <CollapsibleSection show={blockedList.length === 0}>
          <Tapume
            variant="empty"
            size="compact"
            title="Nenhum bloqueio cadastrado"
            description="Quando você criar um bloqueio, ele aparece aqui."
          />
        </CollapsibleSection>
      </div>
    </div>
  );
};