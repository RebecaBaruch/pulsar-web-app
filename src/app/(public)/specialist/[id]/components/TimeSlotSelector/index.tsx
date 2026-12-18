"use client";
import React from "react";
import SelectDateTapume from "./SelectDateTapume";
import TimeSlotsSkeleton from "./TimeSlotsSkeleton";
import NoAvailableTimeSlots from "./NoAvailableTimeSlots";

interface TimeSlotSelectorProps {
  selectedDate: Date | null;
  selectedTime: string | null;
  onSelectTime: (time: string) => void;
  timeSlots?: string[]; // from backend
  loading?: boolean;
}

export default function TimeSlotSelector({
  selectedDate,
  selectedTime,
  onSelectTime,
  timeSlots = [],
  loading = false,
}: TimeSlotSelectorProps) {
  if (!selectedDate) {
    return (
      <SelectDateTapume />
    );
  }

  return (
    <div className="bg-white rounded-lg">
      {loading ? (
        <TimeSlotsSkeleton />
      ) : timeSlots.length === 0 ? (
        <NoAvailableTimeSlots />
      ) : (
        <div className="w-full grid grid-cols-3 sm:grid-cols-4 md:grid-cols-2 gap-2">
          {timeSlots.map((t) => (
            <button
              key={t}
              onClick={() => onSelectTime(t)}
              className={`flex items-center justify-center
                px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer
                ${selectedTime !== t ? "bg-gray-100 hover:bg-blue-100 text-gray-700" : ""}
                ${selectedTime === t ? "bg-blue-600 text-white" : ""}
              `}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
