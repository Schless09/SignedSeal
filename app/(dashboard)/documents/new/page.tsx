import Link from "next/link";

import { NewDocumentForm } from "./new-document-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function NewDocumentPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard">← Back</Link>
          </Button>
        </div>
        <h1 className="font-display text-3xl text-navy md:text-4xl">
          New document
        </h1>
        <p className="text-muted-foreground">
          Upload a PDF and optionally invite signers. Status starts as{" "}
          <span className="font-medium text-foreground">Draft</span> with no
          signers, or{" "}
          <span className="font-medium text-foreground">Pending</span> when
          invitations are created.
        </p>
      </div>

      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="text-lg">Envelope details</CardTitle>
          <CardDescription>
            Supported: PDF uploads to Supabase Storage and signer rows in your
            database.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewDocumentForm />
        </CardContent>
      </Card>
    </div>
  );
}
