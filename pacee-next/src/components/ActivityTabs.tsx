"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { activityData, type ActivityItem } from "@/data/activity";

const tabs = [
  { id: "games", label: "Games" },
  { id: "communities", label: "Communities" },
  { id: "events", label: "Events" },
  { id: "venues", label: "Venues" },
] as const;

function Card({ item }: { item: ActivityItem }) {
  const inner = (
    <>
      {item.demo ? <span className="demo-badge">DEMO</span> : null}
      <div className={`activity-visual ${item.tone}`}>
        <div className="field-lines"></div>
        <span className="visual-tag">{item.tag}</span>
      </div>
      <h3>{item.title}</h3>
      <div className="meta">{item.meta}</div>
      <div className="card-foot">
        <span className="spots">{item.foot}</span>
        <span>{item.action} →</span>
      </div>
    </>
  );

  if (item.href) {
    return (
      <Link className="activity-card reveal visible" href={item.href}>
        {inner}
      </Link>
    );
  }

  return <article className="activity-card reveal visible">{inner}</article>;
}

export default function ActivityTabs({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("games");

  return (
    <>
      <div className="live-head">
        {children}
        <div className="tabs reveal visible">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`tab${tab === item.id ? " active" : ""}`}
              data-tab={item.id}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <div className="activity-grid" id="activityGrid">
        {activityData[tab].map((item) => (
          <Card key={item.title} item={item} />
        ))}
      </div>
    </>
  );
}
