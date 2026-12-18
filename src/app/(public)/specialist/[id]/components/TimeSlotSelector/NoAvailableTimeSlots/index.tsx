import React from "react";
import { faCalendarXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export default function NoAvailableTimeSlots() {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 py-5 text-center">
      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm">
        <FontAwesomeIcon
          icon={faCalendarXmark}
          className="text-gray-400"
          size="sm"
          aria-hidden
        />
      </div>
      <p className="text-[11px] font-medium text-gray-600">
        Nenhum horário nesta data
      </p>
      <p className="max-w-[11rem] text-[10px] leading-snug text-gray-500">
        Tente outro dia no calendário.
      </p>
    </div>
  );
}