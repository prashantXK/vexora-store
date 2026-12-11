"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { useCompare } from "@/store/compare";

/**
 * Removes one product from the active comparison and rewrites the URL to
 * match the store — the page re-renders from the new ?ids= value. With one
 * product left, removal returns to the honest empty state.
 */
export function CompareRemoveButton({
  productId,
  remainingIds,
}: {
  productId: string;
  remainingIds: string[];
}) {
  const router = useRouter();
  const remove = useCompare((s) => s.remove);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    remove(productId);
    startTransition(() => {
      router.replace(
        remainingIds.length > 0 ? `/compare?ids=${remainingIds.join(",")}` : "/compare",
      );
    });
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={handleClick}
      aria-label="Remove from comparison"
      className="text-fg-subtle hover:text-danger"
    >
      <Trash2 className="size-3.5" aria-hidden="true" /> Remove
    </Button>
  );
}
