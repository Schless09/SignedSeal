import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { AuditLogRow, DocumentRow, SignerRow } from "@/types";

function docStatusBadge(status: DocumentRow["status"]) {
  switch (status) {
    case "draft":
      return <Badge variant="draft">Draft</Badge>;
    case "pending":
      return <Badge variant="pending">Pending</Badge>;
    case "completed":
      return <Badge variant="completed">Completed</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

function signerStatusBadge(status: SignerRow["status"]) {
  switch (status) {
    case "pending":
      return <Badge variant="pending">Pending</Badge>;
    case "signed":
      return <Badge variant="completed">Signed</Badge>;
    case "declined":
      return <Badge variant="destructive">Declined</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export default async function DocumentDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("*")
    .eq("id", params.id)
    .eq("owner_id", user.id)
    .single();

  if (docError || !doc) {
    notFound();
  }

  const document = doc as DocumentRow;

  const { data: signers } = await supabase
    .from("signers")
    .select("*")
    .eq("document_id", document.id)
    .order("id", { ascending: true });

  const { data: audit } = await supabase
    .from("audit_log")
    .select("*")
    .eq("document_id", document.id)
    .order("timestamp", { ascending: false });

  const signerRows = (signers ?? []) as SignerRow[];
  const auditRows = (audit ?? []) as AuditLogRow[];

  const site =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" asChild className="-ml-3 w-fit">
            <Link href="/dashboard">← All documents</Link>
          </Button>
          <h1 className="font-display text-3xl text-navy md:text-4xl">
            {document.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {docStatusBadge(document.status)}
            <span>
              Created {new Date(document.created_at).toLocaleString()}
            </span>
          </div>
        </div>
        {document.file_url ? (
          <Button asChild variant="outline">
            <a href={document.file_url} target="_blank" rel="noreferrer">
              Open PDF
            </a>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-lg">Signers</CardTitle>
            <CardDescription>
              Share individual signing links (stubbed invitations log to the
              server console).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {signerRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No signers yet. Edit flow can be added later—create a new
                document to add recipients.
              </p>
            ) : (
              <ul className="space-y-3">
                {signerRows.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-lg border border-border/60 bg-card/40 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium">{s.email}</p>
                        {s.name ? (
                          <p className="text-sm text-muted-foreground">{s.name}</p>
                        ) : null}
                      </div>
                      {signerStatusBadge(s.status)}
                    </div>
                    <p className="mt-2 break-all text-xs text-muted-foreground">
                      Signing link:{" "}
                      <Link
                        href={`/sign/${s.signing_token}`}
                        className="text-emerald hover:underline"
                      >
                        {site}/sign/{s.signing_token}
                      </Link>
                    </p>
                    {s.signed_at ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Signed at {new Date(s.signed_at).toLocaleString()}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="text-lg">Audit log</CardTitle>
            <CardDescription>
              Immutable history of envelope events (stored in Supabase).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {auditRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No events yet.</p>
            ) : (
              <ul className="space-y-3">
                {auditRows.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <Separator className="mb-3" />
                    <p className="font-medium text-foreground">{entry.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.actor} ·{" "}
                      {new Date(entry.timestamp).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
