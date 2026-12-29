"use client";

import { useState } from "react";
import {
  venueOsDemoTabs,
  type VenueOsDemoTabId,
} from "@/data/venueos";

export default function VenueOsHeroDemo() {
  const [activeId, setActiveId] = useState<VenueOsDemoTabId>("memberships");
  const [selectedRowId, setSelectedRowId] = useState<string | null>(
    venueOsDemoTabs[0]?.rows[0]?.id ?? null,
  );

  const active = venueOsDemoTabs.find((tab) => tab.id === activeId) ?? venueOsDemoTabs[0];

  function selectTab(id: VenueOsDemoTabId) {
    const tab = venueOsDemoTabs.find((t) => t.id === id);
    if (!tab) return;
    setActiveId(id);
    setSelectedRowId(tab.rows[0]?.id ?? null);
  }

  const selected = active.rows.find((row) => row.id === selectedRowId) ?? active.rows[0];

  return (
    <div className="venueos-hero-visual">
      <p className="venueos-diagram-label">Interactive preview — sample data only</p>
      <div className="venueos-screen venueos-screen-live" aria-label="VenueOS operations preview">
        <div className="venueos-screen-top">
          <span>VenueOS</span>
          <span className="venueos-screen-pill">Operations</span>
        </div>

        <div className="venueos-screen-nav" role="tablist" aria-label="VenueOS modules">
          {venueOsDemoTabs.map((tab) => {
            const isActive = tab.id === active.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`venueos-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`venueos-panel-${tab.id}`}
                className={isActive ? "is-active" : undefined}
                onClick={() => selectTab(tab.id)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          className="venueos-screen-body"
          role="tabpanel"
          id={`venueos-panel-${active.id}`}
          aria-labelledby={`venueos-tab-${active.id}`}
        >
          <div className="venueos-screen-panel">
            <strong>{active.panelTitle}</strong>
            <ul>
              {active.rows.map((row) => {
                const isSelected = row.id === selected?.id;
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={`venueos-desk-row${isSelected ? " is-selected" : ""}`}
                      onClick={() => setSelectedRowId(row.id)}
                      aria-pressed={isSelected}
                    >
                      <span>{row.label}</span>
                      <em>{row.status}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
            {selected ? (
              <p className="venueos-desk-detail">
                Selected: <strong>{selected.label}</strong> · {selected.status}
              </p>
            ) : null}
          </div>

          <div className="venueos-screen-side">
            <div className="venueos-screen-chip">
              <b>Org</b>
              <span>{active.context.org}</span>
            </div>
            <div className="venueos-screen-chip">
              <b>Role</b>
              <span>{active.context.role}</span>
            </div>
            <div className="venueos-screen-chip accent">
              <b>Access</b>
              <span>{active.context.access}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
