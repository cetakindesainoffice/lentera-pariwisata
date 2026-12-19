import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AlertCircle, CircleCheck, Info, TriangleAlert } from "lucide-react";

type Tone = "info" | "success" | "warning" | "danger";

const tones: Record<Tone, { wrap: string; icon: ReactNode }> = {
  info: {
    wrap: "border-sky-200 bg-sky-50 text-sky-900",
    icon: <Info className="size-4 shrink-0" strokeWidth={1.5} />,
  },
  success: {
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: <CircleCheck className="size-4 shrink-0" strokeWidth={1.5} />,
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50 text-amber-900",
    icon: <TriangleAlert className="size-4 shrink-0" strokeWidth={1.5} />,
  },
  danger: {
    wrap: "border-red-200 bg-red-50 text-red-900",
    icon: <AlertCircle className="size-4 shrink-0" strokeWidth={1.5} />,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <div
      role="alert"
      className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm", tones[tone].wrap, className)}
      {...props}
    >
      <span className="mt-0.5">{tones[tone].icon}</span>
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-[0.92em] opacity-90">{children}</div> : null}
      </div>
    </div>
  );
}
