import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-v flex flex-col items-center py-24 text-center sm:py-32">
      <LogoMark className="size-10 text-accent" />
      <p className="text-eyebrow mt-6">Error 404</p>
      <h1 className="text-display mt-3 text-4xl sm:text-5xl">
        This vault door
        <br />
        doesn&rsquo;t exist.
      </h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-fg-muted">
        The page you&rsquo;re looking for was moved, renamed, or never existed.
        The catalog is one click away.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" asChild>
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back home
          </Link>
        </Button>
        <Button asChild>
          <Link href="/c/all">Browse the catalog</Link>
        </Button>
      </div>
    </div>
  );
}
