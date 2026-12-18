import React from "react";
import Calendar from "../Calendar";
import TimeSlotSelector from "../TimeSlotSelector";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { BookingCardProps } from "../../types";
import BookingContentSkeleton from "../BookingContentSkeleton";

export default function BookingCard({
  selectedDate,
  setSelectedDate,
  selectedTime,
  setSelectedTime,
  onMonthChange,
  availableDates,
  datesLoading,
  timeSlots,
  timeLoading,
  isAuthenticated,
  onSchedule,
}: BookingCardProps) {
  const [calendarReady, setCalendarReady] = React.useState(false);
  const [timeslotReady, setTimeslotReady] = React.useState(false);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setCalendarReady(true));

    return () => cancelAnimationFrame(id);
  }, []);

  React.useEffect(() => {
    const id = requestAnimationFrame(() => setTimeslotReady(true));

    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <>
      <h3 className="font-semibold">Agende sua consulta</h3>
      <div className="flex min-w-0 flex-col md:flex-row gap-4 md:gap-5">
        <div className="min-w-0 flex-4/7 w-full flex flex-col gap-3">
          {calendarReady ? (
            <Calendar
              selectedDate={selectedDate}
              onSelectDate={(d) => setSelectedDate(d)}
              availableDates={availableDates}
              datesLoading={datesLoading}
              onMonthChange={onMonthChange}
            />
          ) : (
            <BookingContentSkeleton />
          )}
        </div>

        <div className="min-w-0 flex-3/7 w-full flex flex-col gap-3">
          <p className="text-xs text-gray-500">Horários disponíveis</p>
          {timeslotReady ? (
            <TimeSlotSelector
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              onSelectTime={setSelectedTime}
              timeSlots={timeSlots}
              loading={timeLoading}
            />
          ) : (
            <BookingContentSkeleton />
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-gray-light">
        <PrimaryButton
          text={isAuthenticated ? "Agendar" : "Fazer login"}
          onClick={onSchedule}
          isDisabled={!selectedDate || !selectedTime}
        />

        {!isAuthenticated && (
          <p className="text-xs text-gray-500 mt-2 text-center">
            Você precisa fazer login para agendar uma sessão
          </p>
        )}
      </div>
    </>
  );
}
