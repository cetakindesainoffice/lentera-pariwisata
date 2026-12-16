"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

export function ActionButton({
  action,
  label,
  confirmText,
  variant = "primary",
  size = "sm",
  className,
  successMessage = "Berhasil diproses.",
}: {
  action: () => Promise<ActionResult>;
  label: string;
  confirmText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  successMessage?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleClick() {
    setError(null);
    if (confirmText && !window.confirm(confirmText)) return;

    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(result.error);
          toast.error(result.error);
          return;
        }
        toast.success(successMessage);
        router.refresh();
      } catch {
        setError("Terjadi kesalahan. Coba lagi.");
        toast.error("Terjadi kesalahan. Coba lagi.");
      }
    });
  }

  return (
    <div className={className}>
      <Button variant={variant} size={size} loading={pending} onClick={handleClick} type="button">
        {label}
      </Button>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
