"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Print action for the invoice page — hidden in print output. */
export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()} className="no-print">
      <Printer className="size-4" aria-hidden="true" /> Print / save as PDF
    </Button>
  );
}
