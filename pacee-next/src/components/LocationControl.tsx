"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocationPreference } from "@/components/LocationProvider";
import FilterDropdown from "@/components/FilterDropdown";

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

type PanelPos = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export default function LocationControl({
  className = "",
}: LocationControlProps) {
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
    ensureCitiesLoaded,
  } = useLocationPreference();

  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState<PanelPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const cityOptions = cities.includes(city) || !city
    ? cities
    : [city, ...cities];

  const hasCityFilter = Boolean(city.trim());

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setPanelPos(null);
      return;
    }

    function placePanel() {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const width = Math.min(380, window.innerWidth - 32);
      const left = Math.max(
        16,
        Math.min(rect.left, window.innerWidth - width - 16),
      );

      // Keep the panel below the trigger.
      const top = rect.bottom + 8;

      setPanelPos({
        top,
        left,
        width,
        maxHeight: Math.max(0, window.innerHeight - top - 16),
      });
    }

    placePanel();

    window.addEventListener("resize", placePanel);
    window.addEventListener("scroll", placePanel, true);

    return () => {
      window.removeEventListener("resize", placePanel);
      window.removeEventListener("scroll", placePanel, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;

      if (
        rootRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }

      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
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
      className={`location-bar${open ? " is-open" : ""}${
        coords ? " has-gps" : ""
      }${hasCityFilter ? " has-city" : ""}${
        className ? ` ${className}` : ""
      }`}
    >
      <div className="location-trigger-wrap">
        <button
          ref={triggerRef}
          type="button"
          className="location-trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            if (!open) ensureCitiesLoaded();
            setOpen((value) => !value);
          }}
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
          <span
            className="location-nearby"
            title="Browser location is active"
          >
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
            position: "fixed",
            top: panelPos.top,
            left: panelPos.left,
            width: panelPos.width,
            height: "auto",
            maxHeight: panelPos.maxHeight,
            overflow: "auto",
            zIndex: 200,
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
            <div className="location-panel-field">
              <span className="location-panel-label">City</span>
              <FilterDropdown
                label="City"
                value={city}
                options={[
                  { label: "All cities", value: "" },
                  ...cityOptions.map((name) => ({
                    label: name,
                    value: name,
                  })),
                ]}
                disabled={citiesLoading && cities.length === 0}
                onChange={(value) => {
                  setCity(value);
                  setOpen(false);
                }}
              />
            </div>

            {citiesLoading ? (
              <p className="location-panel-hint">Loading citiesâ€¦</p>
            ) : null}
          </div>

          <div className="location-panel-divider" role="separator" />

          <div className="location-panel-section">
            <p className="location-panel-label">Device location</p>
            <p className="location-panel-hint">
              Nearby ranks by distance. It doesnâ€™t replace your city filter.
            </p>

            <div className="location-panel-actions">
              <button
                type="button"
                className="btn btn-ghost location-panel-btn location-panel-btn-primary"
                disabled={geoStatus === "pending"}
                onClick={() => void requestLocation()}
              >
                {geoStatus === "pending"
                  ? "Locatingâ€¦"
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
