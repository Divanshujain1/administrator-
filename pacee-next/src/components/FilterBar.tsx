"use client";

import { useState } from "react";

export default function FilterBar({ labels, defaultActive = 0 }: { labels: string[]; defaultActive?: number }) {
  const [active, setActive] = useState(defaultActive);

  return (
    <div className="filters">
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          className={`filter${index === active ? " active" : ""}`}
          onClick={() => setActive(index)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
