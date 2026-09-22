"use client";

import Link from "next/link";
import StatusBadge from "./StatusBadge";
import type { OperationalAlert } from "./mockData";

type AlertsPanelProps = {
  alerts: OperationalAlert[];
  onDismiss: (id: string) => void;
};

const severityLabel: Record<OperationalAlert["severity"], string> = {
  critical: "Critical",
  warning: "Attention",
  info: "Note",
};

export default function AlertsPanel({ alerts, onDismiss }: AlertsPanelProps) {
  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-dark2">
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-[family-name:var(--font-syne)] text-xl font-bold text-cream">
          Action centre
        </h2>
        <p className="mt-1 text-xs text-cream-dim">Highest-priority operational tasks</p>
      </div>

      <div className="flex-1 divide-y divide-border">
        {alerts.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-[family-name:var(--font-syne)] font-bold text-cream">All clear</p>
            <p className="mt-2 text-sm text-cream-dim">No items need attention right now.</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <article key={alert.id} className="flex flex-col gap-3 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  kind="severity"
                  status={alert.severity}
                  label={severityLabel[alert.severity]}
                />
                {alert.dismissible ? (
                  <button
                    type="button"
                    onClick={() => onDismiss(alert.id)}
                    className="ml-auto text-[11px] font-semibold tracking-wide text-cream-dim uppercase hover:text-cream"
                  >
                    Dismiss
                  </button>
                ) : null}
              </div>
              <div>
                <h3 className="font-[family-name:var(--font-syne)] text-sm font-bold text-cream">
                  {alert.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-cream-dim">{alert.detail}</p>
              </div>
              <Link
                href={alert.href}
                className="inline-flex w-fit rounded-[3px] border border-border px-3 py-1.5 text-[11px] font-bold tracking-wide text-cream uppercase transition-colors hover:border-orange/40 hover:text-orange"
              >
                {alert.ctaLabel}
              </Link>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
