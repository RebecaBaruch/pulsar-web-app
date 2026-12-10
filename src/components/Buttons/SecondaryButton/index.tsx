import React from "react";

type ColorOption = "blue" | "green" | "red";
const colorStyles: Record<ColorOption, string> = {
  blue: "border-blue text-blue hover:border-blue-700 hover:text-blue-700 disabled:hover:border-blue-300",
  green:
    "border-green text-green hover:border-green-700 hover:text-green-700 disabled:hover:border-green-300",
  red: "border-red text-red hover:border-red-700 hover:text-red-700 disabled:hover:border-red-300",
};

type SecondaryButtonProps = {
  text: string;
  onClick?: () => void;
  isDisabled?: boolean;
  color?: ColorOption;
  type?: "button" | "submit" | "reset";
  size?: "default" | "compact";
  fullWidth?: boolean;
  "aria-describedby"?: string;
};

const sizeStyles = {
  default: "p-3 py-4 lg:py-3 text-xs lg:text-sm",
  compact: "px-3 py-2 text-[11px] md:px-3 md:py-3 md:text-xs lg:text-sm",
};

const SecondaryButton = ({
  text,
  onClick,
  isDisabled,
  color = "blue",
  type = "button",
  size = "default",
  fullWidth = true,
  "aria-describedby": ariaDescribedBy,
}: SecondaryButtonProps) => {
  return (
    <button
      onClick={onClick}
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-describedby={ariaDescribedBy}
      className={`
    ${fullWidth ? "w-full" : "w-auto"}
    border
    bg-transparent
    font-semibold
    whitespace-nowrap
    rounded
    cursor-pointer
    disabled:cursor-not-allowed
    disabled:border-gray-light
    disabled:bg-gray-lightest
    disabled:text-gray
    disabled:opacity-100
    transition-colors
    focus:outline-none
    focus-visible:ring-2
    focus-visible:ring-blue
    focus-visible:ring-offset-2
    motion-reduce:transition-none
    ${sizeStyles[size]}
    ${colorStyles[color]}
  `}
    >
      {text}
    </button>
  );
};

export default SecondaryButton;
