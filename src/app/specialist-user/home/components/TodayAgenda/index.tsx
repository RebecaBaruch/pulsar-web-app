import LinkButton from "@/components/LinkButton";
import { clientCardClass } from "@/components/ClientPage";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { FaCheck, FaClock } from "react-icons/fa6";

export interface TodayAgendaData {
  completed: number;
  remaining: number;
  total: number;
  progressPercentage: number;
}

interface TodayAgendaProps {
  data: TodayAgendaData;
}

export function TodayAgenda({ data }: TodayAgendaProps) {
  const clampedProgress = Math.min(Math.max(data.progressPercentage, 0), 100);

  return (
    <div
      className={`${clientCardClass} flex h-full w-full flex-col justify-between p-4 shadow-md-gray-light md:p-5`}
    >
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-base font-bold text-gray-darkest md:text-lg">
            Agenda de hoje
          </h3>
          <p className="mt-1 text-xs text-gray-500 md:text-sm">
            Acompanhe o status dos seus atendimentos de hoje.
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-gray-500 uppercase md:text-sm">
              Concluído
            </span>
            <span className="text-base font-bold text-blue md:text-lg">
              {clampedProgress}%
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-blue transition-all duration-500 ease-out"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex min-h-[5.5rem] flex-col justify-between rounded-lg bg-green-100/60 p-3">
            <div className="flex items-center gap-2 text-green-700">
              <FaCheck size={12} className="shrink-0" />
              <span className="text-[10px] font-bold tracking-wide uppercase md:text-xs">
                Concluídos ({data.completed})
              </span>
            </div>
            <span className="mt-2 text-2xl font-bold text-gray-darkest">
              {data.completed}
            </span>
          </div>

          <div className="flex min-h-[5.5rem] flex-col justify-between rounded-lg bg-blue-100/70 p-3">
            <div className="flex items-center gap-2 text-blue-700">
              <FaClock size={12} className="shrink-0" />
              <span className="text-[10px] font-bold tracking-wide uppercase md:text-xs">
                Restantes ({data.remaining})
              </span>
            </div>
            <span className="mt-2 text-2xl font-bold text-gray-darkest">
              {data.remaining}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex w-full justify-end">
        <LinkButton
          href={RoutesUrls.SPECIALIST_SCHEDULE}
          text="Agenda completa →"
        />
      </div>
    </div>
  );
}