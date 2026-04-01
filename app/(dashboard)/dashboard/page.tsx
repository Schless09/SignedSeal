import Link from "next/link";
import { redirect } from "next/navigation";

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
import type { DocumentRow } from "@/types";

function statusBadge(status: DocumentRow["status"]) {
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

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: documents, error } = await supabase
    .from("documents")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div>
        <p className="text-destructive">
          Could not load documents. Apply the Supabase schema and check RLS
          policies.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      </div>
    );
  }

  const rows = (documents ?? []) as DocumentRow[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-navy md:text-4xl">
            Documents
          </h1>
          <p className="mt-1 text-muted-foreground">
            Track envelopes from draft through completion.
          </p>
        </div>
        <Button asChild variant="accent">
          <Link href="/documents/new">New document</Link>
        </Button>
      </div>

      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">Recent activity</CardTitle>
          <CardDescription>
            Status updates when you add signers and when everyone has signed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-12 text-center">
              <p className="text-muted-foreground">
                No documents yet. Upload a PDF to create your first envelope.
              </p>
              <Button asChild className="mt-4" variant="outline">
                <Link href="/documents/new">Upload PDF</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Title</th>
                    <th className="pb-3 pr-4 font-medium">Status</th>
                    <th className="pb-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((doc) => (
                    <tr
                      key={doc.id}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="py-3 pr-4">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="font-medium text-foreground hover:text-emerald hover:underline"
                        >
                          {doc.title}
                        </Link>
                      </td>
                      <td className="py-3 pr-4">{statusBadge(doc.status)}</td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(doc.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
