"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import styles from "../styles/FilterBar.module.css";

type FilterOption = { label: string; value: string };

function Chevron({ open }: { open?: boolean }) {
  return (
    <svg
      className={`${styles.chevron}${open ? ` ${styles.chevronOpen}` : ""}`}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4 6.25 8 10l4-3.75"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FilterDropdown({
  options,
  currentValue,
  ariaLabel,
  onChange,
  disabled = false,
}: {
  options: FilterOption[];
  currentValue: string;
  ariaLabel: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const selectedIndex = options.findIndex(
    (option) => option.value === currentValue
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const triggerLabel = selectedOption?.label ?? options[0]?.label ?? "";
  const isFiltered = currentValue !== "";

  const listOpen = open && !disabled;

  function openList() {
    if (disabled) return;

    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];

    if (option) onChange?.(option.value);

    setOpen(false);
  }

  // Close on outside pointer press.
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  // Keep the highlighted option visible in the scrollable list.
  useEffect(() => {
    if (!open) return;

    document
      .getElementById(`${baseId}-option-${activeIndex}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex, baseId]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = options.length - 1;

    if (disabled) return;

    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openList();
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, last));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default: {
        // Simple type-ahead: jump to the next option starting with the key.
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
          const letter = event.key.toLowerCase();
          const ordered = [
            ...options.slice(activeIndex + 1),
            ...options.slice(0, activeIndex + 1),
          ];
          const match = ordered.find((option) =>
            option.label.toLowerCase().startsWith(letter)
          );

          if (match) setActiveIndex(options.indexOf(match));
        }
      }
    }
  }

  return (
    <div
      ref={wrapRef}
      className={styles.dropdown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <div
        role="combobox"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={listOpen}
        aria-disabled={disabled || undefined}
        aria-controls={listId}
        aria-activedescendant={listOpen ? optionId(activeIndex) : undefined}
        className={`${styles.trigger}${
          isFiltered ? ` ${styles.triggerActive}` : ""
        }${listOpen ? ` ${styles.triggerOpen}` : ""}${
          disabled ? ` ${styles.triggerDisabled}` : ""
        }`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
      >
        <span className={styles.triggerLabel}>{triggerLabel}</span>
        <Chevron open={listOpen} />
      </div>

      {listOpen && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={styles.list}
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;

            return (
              <li
                key={`${option.label}-${index}`}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                className={`${styles.option}${
                  index === activeIndex ? ` ${styles.optionActive}` : ""
                }${isSelected ? ` ${styles.optionSelected}` : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {isSelected && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="m3.5 8.5 3 3 6-7"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function FilterBar({
  labels,
  values,
  activeValue,
  defaultActive = 0,
  onChange,
  variant = "chips",
  ariaLabel = "Filter",
  disabled = false,
}: {
  labels: string[];
  values?: string[];
  activeValue?: string;
  defaultActive?: number;
  onChange?: (value: string) => void;
  /**
   * "chips" (default) keeps the original button row used by other pages.
   * "dropdown" renders the same labels/values as a compact, scrollable list.
   */
  variant?: "chips" | "dropdown";
  ariaLabel?: string;
  /** Only applies to the "dropdown" variant. */
  disabled?: boolean;
}) {
  const filterValues = values || labels;

  const currentValue =
    activeValue !== undefined
      ? activeValue
      : filterValues[defaultActive] || "";

  if (variant === "dropdown") {
    return (
      <FilterDropdown
        ariaLabel={ariaLabel}
        currentValue={currentValue}
        options={labels.map((label, index) => ({
          label,
          value: filterValues[index] ?? label,
        }))}
        onChange={onChange}
        disabled={disabled}
      />
    );
  }

  return (
    <div className="filters">
      {labels.map((label, index) => {
        const value = filterValues[index] ?? label;
        const active = value === currentValue;

        return (
          <button
            key={label}
            type="button"
            className={`filter${active ? " active" : ""}`}
            onClick={() => onChange?.(value)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}