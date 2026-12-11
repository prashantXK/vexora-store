"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { Clock, CornerDownLeft, Search, TrendingUp, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { PlatformMonogram } from "@/components/product/cover-tile";
import Image from "next/image";
import { popularSearches, site } from "@/lib/config/site";
import { formatINR } from "@/lib/format/currency";
import type { SearchHit } from "@/lib/services/catalog";
import { cn } from "@/lib/utils";

const RECENTS_KEY = "gamevault-recent-searches";
const MAX_RECENTS = 5;

function loadRecents(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENTS) : [];
  } catch {
    return [];
  }
}

function persistRecents(recents: string[]) {
  try {
    window.localStorage.setItem(RECENTS_KEY, JSON.stringify(recents));
  } catch {
    /* storage unavailable — recents simply won't persist */
  }
}

/**
 * Catalog search: debounced ranked matching against the catalog database
 * via /api/search (Phase 3), recent + popular suggestions, full keyboard
 * support and ⌘K binding.
 */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-[55] bg-black/55 backdrop-blur-[2px]" />
        <RadixDialog.Content
          aria-label="Search Vexora"
          className={cn(
            "clip-safe-focus fixed left-1/2 top-[12vh] z-[56] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2",
            "overflow-hidden rounded-xl border border-line bg-surface-1 shadow-pop animate-fade-in",
          )}
        >
          <RadixDialog.Title className="sr-only">Search Vexora</RadixDialog.Title>
          {/* Panel mounts only while open — query state resets naturally on close */}
          <SearchPanel onOpenChange={onOpenChange} />
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

function SearchPanel({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [rawQuery, setRawQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  // Last resolved query + its hits; render derives everything from this,
  // so no setState is called synchronously inside the effect.
  const [resolved, setResolved] = useState<{ q: string; hits: SearchHit[] }>({
    q: "",
    hits: [],
  });
  // Client-only (panel never renders during SSR), so reading storage here is safe.
  const [recents, setRecents] = useState<string[]>(() => loadRecents());

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(rawQuery), 150);
    return () => window.clearTimeout(id);
  }, [rawQuery]);

  // The dialog is a client component — it reaches the database through
  // the /api/search route handler rather than importing the server-only
  // catalog service directly.
  useEffect(() => {
    const q = debounced.trim();
    if (!q) return;
    let cancelled = false;
    fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8`)
      .then((res) => res.json() as Promise<{ hits?: SearchHit[] }>)
      .then((data) => {
        if (!cancelled) setResolved({ q, hits: Array.isArray(data.hits) ? data.hits : [] });
      })
      .catch(() => {
        if (!cancelled) setResolved({ q, hits: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const isSearching = debounced.trim() !== "" && resolved.q !== debounced.trim();
  const results = resolved.q === debounced.trim() ? resolved.hits : [];

  const go = useCallback(
    (path: string, record?: string) => {
      if (record) {
        const q = record.trim();
        const next = [q, ...recents.filter((r) => r.toLowerCase() !== q.toLowerCase())]
          .filter(Boolean)
          .slice(0, MAX_RECENTS);
        setRecents(next);
        persistRecents(next);
      }
      onOpenChange(false);
      router.push(path);
    },
    [onOpenChange, router, recents],
  );

  return (
    <>
      {/* Query row */}
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        <input
          autoFocus
          value={rawQuery}
          onChange={(e) => setRawQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (results.length > 0) go(`/p/${results[0].product.slug}`, rawQuery);
              else if (rawQuery.trim()) go(`/search?q=${encodeURIComponent(rawQuery.trim())}`, rawQuery);
            }
          }}
          placeholder="Search consoles, games, brands…"
          autoComplete="off"
          spellCheck={false}
          className="h-12 w-full bg-transparent text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-none"
        />
        {rawQuery && (
          <button
            aria-label="Clear search"
            onClick={() => setRawQuery("")}
            className="inline-flex size-6 items-center justify-center rounded-md text-fg-subtle hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-3.5" />
          </button>
        )}
        <kbd className="hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle sm:block">
          ESC
        </kbd>
      </div>

      {/* Body */}
      <div className="max-h-[50vh] overflow-y-auto p-2">
        {debounced.trim() === "" ? (
          <div className="p-2">
            {recents.length > 0 && (
              <section className="mb-4">
                <p className="flex items-center gap-1.5 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
                  <Clock className="size-3" aria-hidden="true" /> Recent searches
                </p>
                {recents.map((r) => (
                  <button
                    key={r}
                    onClick={() => go(`/search?q=${encodeURIComponent(r)}`)}
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm text-fg-muted hover:bg-surface-2 hover:text-fg"
                  >
                    <Search className="size-3.5 shrink-0 text-fg-subtle" aria-hidden="true" />
                    {r}
                  </button>
                ))}
              </section>
            )}
            <section>
              <p className="flex items-center gap-1.5 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
                <TrendingUp className="size-3" aria-hidden="true" /> Popular right now
              </p>
              <div className="flex flex-wrap gap-1.5 px-1 pt-1">
                {popularSearches.map((term) => (
                  <button
                    key={term}
                    onClick={() => go(`/search?q=${encodeURIComponent(term)}`)}
                    className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs text-fg-muted transition-colors hover:border-accent hover:text-fg"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : results.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-medium text-fg">No matches for “{debounced.trim()}”</p>
            <p className="mt-1 text-xs text-fg-muted">
              Check the spelling or try a platform or brand name.
            </p>
          </div>
        ) : (
          <ul role="listbox" aria-label="Search results">
            {results.map(({ product }, i) => (
              <li key={product.id}>
                <button
                  onClick={() => go(`/p/${product.slug}`, rawQuery)}
                  className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-surface-2"
                >
                  {product.image ? (
                    <span className="relative size-9 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2">
                      <Image
                        src={product.image}
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </span>
                  ) : (
                    <PlatformMonogram platform={product.platforms[0]} className="size-9" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">
                      {product.name}
                    </span>
                    <span className="block text-[11px] text-fg-subtle">
                      {product.brand}
                      {product.platforms.length > 0 && ` · ${product.platforms[0]}`}
                    </span>
                  </span>
                  <span className="text-price text-[13px] text-fg-muted">
                    {formatINR(product.price)}
                  </span>
                  {i === 0 && (
                    <span className="hidden items-center gap-1 rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle sm:flex">
                      <CornerDownLeft className="size-3" aria-hidden="true" /> open
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-line bg-bg-subtle px-4 py-2">
        <span className="text-[11px] text-fg-subtle">{site.name} catalog search</span>
        <span className="hidden font-mono text-[10px] text-fg-subtle sm:block">
          {debounced.trim() && isSearching
            ? "Searching…"
            : debounced.trim()
              ? `${results.length} result${results.length === 1 ? "" : "s"}`
              : "Type to search"}
        </span>
      </div>
    </>
  );
}

/** Global ⌘K / Ctrl+K binding lives next to the dialog it controls. */
export function useGlobalSearchShortcut(onOpen: () => void) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpen]);
}

/** Header trigger button. */
export function SearchTrigger({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <button
      onClick={onOpen}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-md border border-line bg-surface-1 px-3",
        "text-[13px] text-fg-subtle transition-colors hover:border-line-strong hover:text-fg-muted",
        className,
      )}
    >
      <Search className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">Search {site.name}</span>
      <kbd className="ml-auto hidden shrink-0 rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle md:block">
        ⌘K
      </kbd>
    </button>
  );
}
