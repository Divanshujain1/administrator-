"use client";

import { useEffect, useRef, useState } from "react";

type DropdownOption = {
  value: string;
  label: string;
};

type StyledDropdownProps = {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
  ariaLabel?: string;
};

export default function StyledDropdown({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
  ariaLabel,
}: StyledDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      style={{
        position: "relative",
        width: "100%",
        minWidth: 0,
      }}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
            if (!open) {
              event.preventDefault();
              setOpen(true);
            }
          }
        }}
        style={{
          width: "100%",
          minHeight: 46,
          padding: "0 16px",
          border: `1px solid ${open ? "#191918" : "#d9d7d0"}`,
          borderRadius: 16,
          background: "#fff",
          color: selected ? "#191918" : "#77766f",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          textAlign: "left",
          font: "inherit",
          fontWeight: 500,
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
          boxSizing: "border-box",
          boxShadow: open ? "0 0 0 1px #191918" : "none",
          transition: "border-color 140ms ease, box-shadow 140ms ease",
        }}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {selected?.label || placeholder}
        </span>

        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#77766f"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            flexShrink: 0,
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 160ms ease",
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {required && !value && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value=""
          required
          onChange={() => {}}
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none",
          }}
        />
      )}

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel || placeholder}
          style={{
            position: "absolute",
            zIndex: 100,
            top: "calc(100% + 8px)",
            left: 0,
            right: 0,
            padding: 8,
            border: "1px solid #e5e3dc",
            borderRadius: 18,
            background: "#fff",
            boxShadow: "0 12px 32px rgba(25,25,24,0.12)",
            maxHeight: 280,
            overflowY: "auto",
            overscrollBehavior: "contain",
          }}
        >
          {options.map((option) => {
            const active = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  minHeight: 48,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14,
                  padding: "12px 14px",
                  border: 0,
                  borderRadius: 11,
                  background: active ? "#f5f4f0" : "#fff",
                  color: "#191918",
                  font: "inherit",
                  fontWeight: active ? 600 : 400,
                  textAlign: "left",
                  cursor: "pointer",
                }}
                onMouseEnter={(event) => {
                  if (!active) event.currentTarget.style.background = "#f7f6f2";
                }}
                onMouseLeave={(event) => {
                  if (!active) event.currentTarget.style.background = "#fff";
                }}
              >
                <span style={{ overflowWrap: "anywhere" }}>
                  {option.label}
                </span>

                {active && (
                  <svg
                    aria-hidden="true"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#e45436"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ flexShrink: 0 }}
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}