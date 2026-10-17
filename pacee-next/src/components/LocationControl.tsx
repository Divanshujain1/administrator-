"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocationPreference } from "@/components/LocationProvider";

function PinIcon() {
  return (
    <svg
      className="location-pin"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 21s7-5.4 7-11.2A7 7 0 1 0 5 9.8C5 15.6 12 21 12 21Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.5" r="2.2" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`location-chevron${open ? " open" : ""}`}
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

type LocationControlProps = {
  /** @deprecated Kept for call-site compatibility. */
  compact?: boolean;
  className?: string;
};

type PanelPos = { top: number; left: number; width: number };

export default function LocationControl({ className = "" }: LocationControlProps) {
  const {
    city,
    setCity,
    clearCity,
    coords,
    clearCoords,
    geoStatus,
    geoMessage,
    requestLocation,
    cities,
    citiesLoading,
    citiesError,
    reloadCities,
  } = useLocationPreference();

  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState<PanelPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const cityOptions = cities.includes(city) || !city ? cities : [city, ...cities];
  const hasCityFilter = Boolean(city.trim());

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPanelPos(null);
      return;
    }

    function place() {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const width = Math.min(320, window.innerWidth - 32);
      let left = rect.left;
      if (left + width > window.innerWidth - 16) {
        left = Math.max(16, window.innerWidth - width - 16);
      }
      const below = rect.bottom + 10;
      const estimatedHeight = 360;
      const top =
        below + estimatedHeight > window.innerHeight - 16
          ? Math.max(16, rect.top - estimatedHeight - 10)
          : below;
      setPanelPos({ top, left, width });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, coords, citiesError, geoStatus]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const showPanelStatus =
    geoStatus === "pending" ||
    geoStatus === "denied" ||
    geoStatus === "unavailable" ||
    geoStatus === "unsupported" ||
    geoStatus === "granted" ||
    Boolean(citiesError);

  const statusText = citiesError || geoMessage;
  const statusIsWarn =
    Boolean(citiesError) ||
    geoStatus === "denied" ||
    geoStatus === "unavailable" ||
    geoStatus === "unsupported";

  return (
    <div
      ref={rootRef}
      className={`location-bar${open ? " is-open" : ""}${coords ? " has-gps" : ""}${hasCityFilter ? " has-city" : ""}${className ? ` ${className}` : ""}`}
    >
      <div className="location-trigger-wrap">
        <button
          ref={triggerRef}
          type="button"
          className="location-trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="location-trigger-icon" aria-hidden="true">
            <PinIcon />
          </span>
          <span className="location-trigger-city">
            {hasCityFilter ? city : "All cities"}
          </span>
          <ChevronIcon open={open} />
        </button>
        {hasCityFilter ? (
          <button
            type="button"
            className="location-clear"
            aria-label={`Clear ${city} filter`}
            title="Clear city filter"
            onClick={(event) => {
              event.stopPropagation();
              clearCity();
            }}
          >
            ×
          </button>
        ) : null}
        {coords ? (
          <span className="location-nearby" title="Browser location is active">
            Nearby
          </span>
        ) : null}
      </div>

      {open && panelPos ? (
        <div
          ref={panelRef}
          id={panelId}
          className="location-panel"
          role="dialog"
          aria-label="Choose location"
          style={{
            top: panelPos.top,
            left: panelPos.left,
            width: panelPos.width,
          }}
        >
          <div className="location-panel-head">
            <div>
              <p className="location-panel-title">Location</p>
              <p className="location-panel-copy">
                {hasCityFilter
                  ? `Showing people in ${city}`
                  : "Showing people in every city"}
              </p>
            </div>
            {hasCityFilter ? (
              <button
                type="button"
                className="location-panel-clear"
                onClick={() => {
                  clearCity();
                  setOpen(false);
                }}
              >
                Clear filter
              </button>
            ) : null}
          </div>

          <div className="location-panel-section">
            <label className="location-panel-field">
              <span className="location-panel-label">City</span>
              <select
                value={city}
                disabled={citiesLoading && cities.length === 0}
                onChange={(event) => {
                  setCity(event.target.value);
                  setOpen(false);
                }}
              >
                <option value="">All cities</option>
                {cityOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {citiesLoading ? (
              <p className="location-panel-hint">Loading cities…</p>
            ) : null}
          </div>

          <div className="location-panel-divider" role="separator" />

          <div className="location-panel-section">
            <p className="location-panel-label">Device location</p>
            <p className="location-panel-hint">
              Nearby ranks by distance. It doesn’t replace your city filter.
            </p>
            <div className="location-panel-actions">
              <button
                type="button"
                className="btn btn-ghost location-panel-btn location-panel-btn-primary"
                disabled={geoStatus === "pending"}
                onClick={() => void requestLocation()}
              >
                {geoStatus === "pending"
                  ? "Locating…"
                  : coords
                    ? "Refresh location"
                    : "Use my location"}
              </button>
              {coords ? (
                <button
                  type="button"
                  className="btn btn-ghost location-panel-btn"
                  onClick={clearCoords}
                >
                  Clear nearby
                </button>
              ) : null}
              {citiesError ? (
                <button
                  type="button"
                  className="btn btn-ghost location-panel-btn"
                  onClick={() => void reloadCities()}
                >
                  Retry cities
                </button>
              ) : null}
            </div>
          </div>

          {showPanelStatus && statusText ? (
            <p
              className={`location-panel-status${statusIsWarn ? " warn" : ""}`}
              role="status"
            >
              {statusText}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
