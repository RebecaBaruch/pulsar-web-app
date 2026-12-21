"use client";

import React from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export type SessionMoreActionsMenuItem = {
  key: string;
  label: string;
  icon?: IconDefinition;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "danger";
  unavailableHint?: string;
};

type SessionMoreActionsMenuProps = {
  items: SessionMoreActionsMenuItem[];
  menuAriaLabel?: string;
  className?: string;
};

export default function SessionMoreActionsMenu({
  items,
  menuAriaLabel = "Mais ações da sessão",
  className = "",
}: SessionMoreActionsMenuProps) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="flex w-full min-h-10 cursor-pointer items-center justify-center gap-2 rounded border border-blue bg-white px-4 py-2.5 text-xs font-semibold text-blue transition-colors hover:border-blue-700 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 sm:min-h-11 sm:text-sm"
      >
        Mais ações
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`text-[0.65rem] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul
          id={menuId}
          role="menu"
          aria-label={menuAriaLabel}
          className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-md border border-gray-light bg-white py-1 shadow-lg sm:left-auto sm:min-w-[12.5rem]"
        >
          {items.map((item, index) => {
            const hintId = item.unavailableHint
              ? `${menuId}-${item.key}-hint`
              : undefined;
            const isDanger = item.tone === "danger";
            const showDivider = index > 0;

            return (
              <li
                key={item.key}
                role="none"
                className={showDivider ? "border-t border-gray-light" : undefined}
              >
                {item.unavailableHint ? (
                  <span id={hintId} className="sr-only">
                    {item.unavailableHint}
                  </span>
                ) : null}
                <button
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  aria-describedby={hintId}
                  className={`flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isDanger
                      ? "text-red hover:bg-red-50"
                      : "text-gray-darkest hover:bg-gray-lightest"
                  }`}
                  onClick={() => {
                    if (item.disabled || !item.onClick) return;
                    setOpen(false);
                    item.onClick();
                  }}
                >
                  {item.icon ? (
                    <FontAwesomeIcon
                      icon={item.icon}
                      className={isDanger ? undefined : "text-blue"}
                    />
                  ) : null}
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}