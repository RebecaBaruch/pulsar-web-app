import React from "react";
import {
  buttonSizeClass,
  resolveButtonSize,
  type ButtonSizeProp,
} from "../buttonSizes";

type ColorOption = "blue" | "green" | "red" | "white";
const colorStyles: Record<ColorOption, string> = {
  blue: "border-blue text-blue hover:border-blue-700 hover:text-blue-700 disabled:hover:border-blue-300",
  green:
    "border-green text-green hover:border-green-700 hover:text-green-700 disabled:hover:border-green-300",
  red: "border-red text-red hover:border-red-700 hover:text-red-700 disabled:hover:border-red-300",
  white:
    "border-white/80 text-white hover:border-white hover:bg-white/15 disabled:hover:border-white/40 disabled:hover:bg-transparent",
};

type SecondaryButtonProps = {
  text: string;
  onClick?: () => void;
  isDisabled?: boolean;
  color?: ColorOption;
  type?: "button" | "submit" | "reset";
  size?: ButtonSizeProp;
  fullWidth?: boolean;
  "aria-describedby"?: string;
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
  const sizeKey = resolveButtonSize(size);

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
    ${buttonSizeClass[sizeKey]}
    ${colorStyles[color]}
  `}
    >
      {text}
    </button>
  );
};

export default SecondaryButton;
