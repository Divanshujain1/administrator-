import React from "react";
import "./Loader.css";

type LoaderVariant = "page" | "section" | "inline" | "button" | "overlay";

type LoaderProps = {
  variant?: LoaderVariant;
  label?: string;
  className?: string;
};

export default function Loader({
  variant = "inline",
  label = "Loading...",
  className = "",
}: LoaderProps) {
  const spinner = (
    <span
      className="pacee-loader__spinner"
      role="status"
      aria-label={label}
    />
  );

  if (variant === "button") {
    return (
      <span className={`pacee-loader pacee-loader--button ${className}`}>
        {spinner}
        <span>{label}</span>
      </span>
    );
  }

  if (variant === "overlay") {
    return (
      <div className={`pacee-loader pacee-loader--overlay ${className}`}>
        <div className="pacee-loader__content">
          {spinner}
          <span>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pacee-loader pacee-loader--${variant} ${className}`}
      role="status"
      aria-live="polite"
    >
      {spinner}
      <span className="pacee-loader__label">{label}</span>
    </div>
  );
}