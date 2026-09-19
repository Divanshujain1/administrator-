type AuthInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  id: string;
  error?: string;
};

export default function AuthInput({ label, id, error, className = "", ...props }: AuthInputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-xs font-semibold uppercase tracking-wide text-cream-dim"
      >
        {label}
      </label>
      <input
        id={id}
        className={[
          "w-full rounded-lg border bg-dark2 px-4 py-3 text-sm text-cream placeholder-cream-dim/40",
          "outline-none transition-all duration-200",
          "focus:border-orange focus:ring-2 focus:ring-orange/20",
          error
            ? "border-red-500/70 focus:border-red-500 focus:ring-red-500/20"
            : "border-border hover:border-cream-dim/30",
          className,
        ].join(" ")}
        {...props}
      />
      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}
    </div>
  );
}
