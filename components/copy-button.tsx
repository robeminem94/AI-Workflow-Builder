"use client";

import { useState } from "react";
import { Copy, Check, X } from "lucide-react";
import { Button } from "@/components/button";
import { copyText } from "@/lib/copy-text";

export function CopyButton({ label, value }: { label: string; value: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function handleCopy() {
    const copied = await copyText(value);
    setStatus(copied ? "copied" : "failed");
    window.setTimeout(() => setStatus("idle"), copied ? 1600 : 4000);
  }

  return (
    <Button variant="secondary" onClick={handleCopy}>
      {status === "idle" ? <Copy className="h-4 w-4" /> : null}
      {status === "copied" ? <Check className="h-4 w-4" /> : null}
      {status === "failed" ? <X className="h-4 w-4 text-red-600" /> : null}
      <span aria-live="polite">{status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : label}</span>
    </Button>
  );
}
