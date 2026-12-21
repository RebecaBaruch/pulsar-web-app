export type ButtonSize = "sm" | "md" | "default";

/** Mantém compatibilidade com telas que ainda usam `compact`. */
export type ButtonSizeProp = ButtonSize | "compact";

export function resolveButtonSize(size: ButtonSizeProp = "default"): ButtonSize {
  return size === "compact" ? "sm" : size;
}

/** Padding e tipografia alinhados entre Primary e Secondary. */
export const buttonSizeClass: Record<ButtonSize, string> = {
  sm: "min-h-9 gap-1.5 px-3 py-2 text-xs",
  md: "min-h-10 gap-2 px-4 py-2.5 text-xs sm:text-sm",
  default: "min-h-11 gap-2 px-4 py-3 text-sm sm:min-h-12 sm:px-5 sm:py-3.5",
};