import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl text-navy">Page not found</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        The link may be invalid or the resource was removed.
      </p>
      <Button asChild className="mt-8" variant="accent">
        <Link href="/">Back home</Link>
      </Button>
    </div>
  );
}
