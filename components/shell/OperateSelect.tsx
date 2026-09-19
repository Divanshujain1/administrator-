"use client";

import { useEffect, useId, useRef, useState } from "react";

export type OperateSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type OperateSelectProps = {
  id?: string;
  value: string;
  options: OperateSelectOption[];
  onChange: (value: string) => void;
  className?: string;
  "aria-label"?: string;
  disabled?: boolean;
};

export default function OperateSelect({
  id,
  value,
  options,
  onChange,
  className = "",
  "aria-label": ariaLabel,
  disabled = false,
}: OperateSelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const listId = `${selectId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const selected = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    if (idx >= 0) {
      setActiveIndex(idx);
      return;
    }
    const first = options.findIndex((o) => !o.disabled);
    setActiveIndex(first);
  }, [open, value, options]);

  function enabledIndexes() {
    return options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  }

  function commit(next: string) {
    onChange(next);
    setOpen(false);
  }

  function moveActive(delta: number) {
    const enabled = enabledIndexes();
    if (enabled.length === 0) return;
    const pos = enabled.indexOf(activeIndex);
    const nextPos =
      pos < 0 ? 0 : (pos + delta + enabled.length) % enabled.length;
    setActiveIndex(enabled[nextPos]);
  }

  function onTriggerKeyDown(e: React.KeyboardEvent) {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(true);
    }
  }

  function onListKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveActive(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveActive(-1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const opt = options[activeIndex];
      if (opt && !opt.disabled) commit(opt.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        type="button"
        id={selectId}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
        className={[
          "operate-select-trigger flex w-full items-center justify-between gap-2 text-left",
          className,
          open ? "border-orange" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span className="min-w-0 truncate">{selected?.label ?? "Select"}</span>
        <span className="operate-select-chevron shrink-0 text-[10px] leading-none" aria-hidden>
          ▾
        </span>
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={selectId}
          tabIndex={-1}
          onKeyDown={onListKeyDown}
          className="operate-select-menu absolute top-[calc(100%+4px)] right-0 left-0 z-[120] max-h-60 overflow-y-auto rounded-lg border border-border bg-dark2 py-1 shadow-xl"
        >
          {options.map((opt, index) => {
            const isSelected = opt.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={`${opt.value}-${index}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                className={[
                  "operate-select-option cursor-pointer px-3 py-2 text-sm",
                  opt.disabled ? "cursor-not-allowed opacity-40" : "",
                  isActive || isSelected ? "is-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onMouseEnter={() => !opt.disabled && setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (!opt.disabled) commit(opt.value);
                }}
              >
                {opt.label}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
