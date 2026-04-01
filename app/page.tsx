import Link from "next/link";
import { ArrowRight, FileCheck2, Lock, Shield } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/80 bg-card/50 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="font-display text-xl tracking-tight text-navy">
            SignedSeal
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/login"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Log in
            </Link>
            <Button asChild size="sm" variant="accent">
              <Link href="/signup">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-border/60 bg-gradient-to-b from-secondary/40 to-background px-6 py-24 md:py-32">
          <div className="mx-auto max-w-4xl text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-emerald">
              E-signatures for teams that need proof
            </p>
            <h1 className="font-display text-4xl font-normal leading-tight tracking-tight text-navy md:text-5xl lg:text-6xl">
              Agreements that close faster—and hold up later.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              Upload PDFs, invite signers by email, and track every step with a
              tamper-evident audit trail. Built for legal and finance workflows.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Button asChild size="lg" variant="accent">
                <Link href="/signup">
                  Start free
                  <ArrowRight className="ml-1" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">View dashboard</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="mb-12 text-center">
            <h2 className="font-display text-3xl text-navy md:text-4xl">
              Everything you need to run signatures at scale
            </h2>
            <p className="mt-3 text-muted-foreground">
              Minimal surface area, maximum clarity—no clutter, no surprises.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="border-border/80 shadow-none">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/5 text-primary">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">Structured workflows</CardTitle>
                <CardDescription>
                  Draft, send, and complete documents with clear status at every
                  stage—from first upload to final signature.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-border/80 shadow-none">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/5 text-primary">
                  <Shield className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">Audit-ready log</CardTitle>
                <CardDescription>
                  Capture who did what and when across your envelope—designed
                  for internal review and external diligence.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-border/80 shadow-none">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/5 text-primary">
                  <Lock className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">Supabase-backed auth</CardTitle>
                <CardDescription>
                  Email and password authentication with secure session handling
                  via middleware—extend with SSO when you are ready.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>

        <section className="border-t border-border/60 bg-navy px-6 py-20 text-primary-foreground">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 md:flex-row">
            <div>
              <h2 className="font-display text-3xl text-white md:text-4xl">
                Ready to send your first envelope?
              </h2>
              <p className="mt-2 max-w-xl text-white/70">
                Create an account, connect Supabase, and you will be routing
                documents in minutes.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="shrink-0 bg-white text-navy hover:bg-white/90"
            >
              <Link href="/signup">Create account</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} SignedSeal. All rights reserved.
      </footer>
    </div>
  );
}
