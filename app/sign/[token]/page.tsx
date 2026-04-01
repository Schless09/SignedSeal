import Link from "next/link";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { SignForm } from "./sign-form";

export default async function PublicSignPage({
  params,
}: {
  params: { token: string };
}) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_signer_by_token", {
    p_token: params.token,
  });

  if (error || !data || !Array.isArray(data) || data.length === 0) {
    notFound();
  }

  const row = data[0] as {
    signer_id: string;
    document_id: string;
    email: string;
    name: string | null;
    title: string;
    file_url: string | null;
    status: string;
    signed_at: string | null;
  };

  const alreadySigned = row.status === "signed";

  return (
    <div className="min-h-screen bg-gradient-to-b from-secondary/30 to-background">
      <header className="border-b border-border/60 bg-card/40 px-6 py-4 backdrop-blur">
        <Link
          href="/"
          className="font-display text-lg tracking-tight text-navy"
        >
          SignedSeal
        </Link>
      </header>
      <div className="mx-auto flex max-w-lg flex-col gap-8 px-4 py-16">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald">
            Secure signing
          </p>
          <h1 className="mt-2 font-display text-3xl text-navy">
            Review and sign
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This link is unique to you. Do not forward it.
          </p>
        </div>
        <SignForm
          token={params.token}
          documentTitle={row.title}
          signerEmail={row.email}
          signerName={row.name}
          alreadySigned={alreadySigned}
        />
      </div>
    </div>
  );
}
