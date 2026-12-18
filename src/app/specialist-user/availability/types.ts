export interface TimeRange {
  id: string;
  backendId?: string;
  start: string;
  end: string;
  /** Nova faixa ainda não enviada à API */
  isDraft?: boolean;
  /** Faixa salva em edição local até confirmar */
  isEditing?: boolean;
  savedStart?: string;
  savedEnd?: string;
}

export interface DayAvailability {
  dayName: string;
  dayOfWeek?: string;
  enabled: boolean;
  isOpen: boolean; //accordion state
  ranges: TimeRange[];
}