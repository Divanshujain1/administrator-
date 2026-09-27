"use client";

import { useState } from "react";
import FacilityStatusChip from "./FacilityStatusChip";
import { type Facility } from "./mockData";

type FacilityTableProps = {
  facilities: Facility[];
  selectedId: string | null;
  onView: (f: Facility) => void;
  onEdit: (f: Facility) => void;
  onClearFilters: () => void;
  onMenuAction: (label: string, facility: Facility) => void;
};

export default function FacilityTable({
  facilities,
  selectedId,
  onView,
  onEdit,
  onClearFilters,
  onMenuAction,
}: FacilityTableProps) {
  const [menuId, setMenuId] = useState<string | null>(null);

  if (facilities.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-dark px-6 py-12 text-center">
        <p className="font-[family-name:var(--font-syne)] text-xl font-extrabold text-cream">
          No facilities found
        </p>
        <p className="mt-2 text-sm text-cream-dim">
          Try changing your filters or add a new facility.
        </p>
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 rounded-[3px] bg-orange px-3.5 py-2 text-xs font-bold tracking-wide text-ink uppercase hover-accent-lift"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-dark">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-dark2 text-[10px] font-semibold tracking-wide text-cream-dim uppercase">
            <th className="px-3 py-2.5">Facility</th>
            <th className="px-3 py-2.5">Sport</th>
            <th className="px-3 py-2.5">Status</th>
            <th className="px-3 py-2.5">Actions</th>
          </tr>
        </thead>
        <tbody>
          {facilities.map((f) => (
            <tr
              key={f.id}
              onClick={() => onView(f)}
              className={[
                "cursor-pointer border-b border-border last:border-b-0 hover:bg-dark2/80",
                selectedId === f.id ? "bg-orange-dim" : "",
              ].join(" ")}
            >
              <td className="px-3 py-3">
                <p className="font-semibold text-cream">{f.name}</p>
              </td>
              <td className="px-3 py-3">
                <p className="font-semibold text-cream">{f.sport}</p>
              </td>
              <td className="px-3 py-3">
                <FacilityStatusChip status={f.status} />
              </td>
              <td
                className="relative px-3 py-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onView(f)}
                    className="rounded border border-border px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(f)}
                    className="rounded border border-border px-2.5 py-1 text-[11px] font-semibold text-cream hover:border-orange/40 hover:text-orange"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label="More actions"
                    onClick={() => setMenuId(menuId === f.id ? null : f.id)}
                    className="rounded border border-border px-2 py-1 text-[11px] font-semibold text-cream"
                  >
                    ⋯
                  </button>
                </div>
                {menuId === f.id ? (
                  <div className="absolute top-11 right-3 z-20 w-40 rounded-lg border border-border bg-dark2 p-1 shadow-lg">
                    {["Duplicate", "Archive"].map((label) => (
                      <button
                        key={label}
                        type="button"
                        className="block w-full rounded px-2 py-1.5 text-left text-xs text-cream hover:bg-dark2"
                        onClick={() => {
                          setMenuId(null);
                          onMenuAction(label, f);
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
