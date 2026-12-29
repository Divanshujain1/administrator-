
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import styles from "./FilterDropdown.module.css";

export type FilterDropdownOption = {
  label: string;
  value: string;
};

type FilterDropdownProps = {
  label: string;
  options: FilterDropdownOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  /** Wider menu for long labels (e.g. venue names on create-event). */
  wide?: boolean;
  /** Give the selected option a neutral background as well as a checkmark. */
  highlightSelected?: boolean;
  /** Flip above the trigger when there is insufficient room below. */
  flipOnOverflow?: boolean;
  /** Render the list outside clipping ancestors, positioned against the trigger. */
  portal?: boolean;
  /** Shown when value is empty or not in options. */
  placeholder?: string;
};

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`${styles.chevron}${open ? ` ${styles.chevronOpen}` : ""}`}
      width="14"
      height="14"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 4.5 6 7.5 9 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className={styles.check}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m3.5 8.2 3 3 6-6.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function FilterDropdown({
  label,
  options,
  value,
  onChange,
  disabled = false,
  className = "",
  wide = false,
  highlightSelected = false,
  flipOnOverflow = false,
  portal = false,
  placeholder = "Select an option",
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const [renderList, setRenderList] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [portalPosition, setPortalPosition] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listId = useId();

  const matchedIndex = options.findIndex((option) => option.value === value);
  const hasSelection = matchedIndex >= 0;
  const selectedIndex = hasSelection ? matchedIndex : 0;
  const selectedOption = hasSelection ? options[matchedIndex] : undefined;
  const triggerText = selectedOption?.label ?? placeholder;

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        if (listRef.current?.contains(event.target as Node)) return;
        closeList();
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        closeList();
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      optionRefs.current[selectedIndex]?.focus();
    }
  }, [open, selectedIndex]);

  const updateOpenPlacement = useCallback(() => {
    if ((!flipOnOverflow && !portal) || !rootRef.current) {
      setOpenAbove(false);
      return;
    }

    const bounds = rootRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - bounds.bottom - 6;
    const spaceAbove = bounds.top - 6;
    const expectedHeight = Math.min(
      listRef.current?.scrollHeight ?? options.length * 48 + 12,
      320,
      window.innerHeight * 0.55,
    );

    const above = spaceBelow < expectedHeight && spaceAbove > spaceBelow;
    setOpenAbove(above);
    if (portal) {
      const available = above ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(0, Math.min(expectedHeight, available));
      const width = Math.min(Math.max(bounds.width, listRef.current?.scrollWidth ?? 0), window.innerWidth - 32);
      setPortalPosition({
        top: above ? Math.max(8, bounds.top - maxHeight - 6) : bounds.bottom + 6,
        left: Math.max(16, Math.min(bounds.left, window.innerWidth - width - 16)),
        width,
        maxHeight,
      });
    }
  }, [flipOnOverflow, options.length, portal]);

  function closeList() {
    setOpen(false);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setRenderList(false);
      setPortalPosition(null);
      closeTimerRef.current = null;
    }, 150);
  }

  function openList() {
    if (disabled) return;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    updateOpenPlacement();
    setRenderList(true);
    setOpen(true);
  }

  useEffect(() => {
    if (!open || (!flipOnOverflow && !portal)) return;

    function handleViewportChange() {
      updateOpenPlacement();
    }

    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [flipOnOverflow, open, portal, updateOpenPlacement]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  function chooseOption(option: FilterDropdownOption) {
    onChange(option.value);
    closeList();
    triggerRef.current?.focus();
  }

  function handleListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (!options.length) return;

    const currentIndex = optionRefs.current.findIndex(
      (element) => element === document.activeElement
    );

    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowDown":
        nextIndex =
          currentIndex < 0 ? selectedIndex : (currentIndex + 1) % options.length;
        break;
      case "ArrowUp":
        nextIndex =
          currentIndex < 0
            ? selectedIndex
            : (currentIndex - 1 + options.length) % options.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = options.length - 1;
        break;
      case "Tab":
        closeList();
        return;
      default:
        return;
    }

    event.preventDefault();
    optionRefs.current[nextIndex]?.focus();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      !disabled &&
      !open &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      event.preventDefault();
      openList();
    }
  }

  const dropdownList = renderList ? (
    <ul
      ref={listRef}
      id={listId}
      className={`${styles.list}${openAbove && !portal ? ` ${styles.listAbove}` : ""}${open ? ` ${styles.listOpen}` : ` ${styles.listClosing}`}`}
      style={portal && portalPosition ? {
        position: "fixed",
        top: portalPosition.top,
        left: portalPosition.left,
        width: portalPosition.width,
        minWidth: portalPosition.width,
        maxWidth: "calc(100vw - 32px)",
        maxHeight: portalPosition.maxHeight,
        zIndex: 1300,
      } : undefined}
      role="listbox"
      aria-label={label}
      aria-hidden={!open}
      data-location-dropdown={portal ? "true" : undefined}
      onKeyDown={handleListKeyDown}
    >
      {options.map((option, index) => {
        const selected = option.value === value;

        return (
          <li key={option.value}>
            <button
              ref={(element) => {
                optionRefs.current[index] = element;
              }}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={open ? 0 : -1}
              className={`${styles.option}${
                selected ? ` ${styles.optionSelected}` : ""
              }${selected && highlightSelected ? ` ${styles.optionHighlighted}` : ""}`}
              onClick={() => chooseOption(option)}
            >
              <span>{option.label}</span>
              {selected ? <CheckIcon /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  ) : null;

  return (
    <div
      ref={rootRef}
      className={`${styles.dropdown}${wide ? ` ${styles.wide}` : ""}${className ? ` ${className}` : ""}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.trigger}${open ? ` ${styles.triggerOpen}` : ""}${
          hasSelection ? ` ${styles.triggerActive}` : ""
        }${disabled ? ` ${styles.triggerDisabled}` : ""}`}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={`${styles.triggerLabel}${
            hasSelection ? "" : ` ${styles.triggerPlaceholder}`
          }`}
        >
          {triggerText}
        </span>
        <ChevronIcon open={open} />
      </button>

      {portal && dropdownList && typeof document !== "undefined"
        ? createPortal(dropdownList, document.body)
        : dropdownList}
    </div>
  );
}
