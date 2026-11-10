import { cn } from "@/lib/cn";
import { LoaderCircle } from "lucide-react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "success";
  loading?: boolean;
};

export function Button({ variant = "secondary", className, type = "button", loading = false, disabled, children, ...props }: ButtonProps) {
  const variantClass = {
    primary: "border border-graphite bg-graphite text-ivory shadow-sm hover:bg-graphite/90 active:bg-graphite/80",
    secondary: "border border-line bg-panel text-ink hover:bg-canvas active:bg-stone/70",
    outline: "border border-line bg-transparent text-ink hover:bg-canvas active:bg-stone/70",
    ghost: "border border-transparent bg-transparent text-ink hover:bg-stone/50 active:bg-stone/80",
    destructive: "border border-danger bg-danger text-white hover:bg-danger/90 active:bg-danger/80",
    success: "border border-success bg-success text-white hover:bg-success/90 active:bg-success/80",
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-variant={variant}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:translate-y-px disabled:pointer-events-none disabled:opacity-55 disabled:shadow-none disabled:active:translate-y-0",
        variantClass,
        className,
      )}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden="true" size={15} className="animate-spin" />}
      {children}
    </button>
  );
}
