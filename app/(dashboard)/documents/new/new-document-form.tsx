"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";

import { createDocument, type CreateDocumentState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";

const initialState: CreateDocumentState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="accent" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Creating…" : "Create document"}
    </Button>
  );
}

export function NewDocumentForm() {
  const [state, formAction] = useFormState(createDocument, initialState);
  const [rows, setRows] = useState<{ email: string; name: string }[]>([
    { email: "", name: "" },
  ]);
  const [signersJson, setSignersJson] = useState("[]");

  useEffect(() => {
    setSignersJson(
      JSON.stringify(rows.filter((r) => r.email.trim() !== "")),
    );
  }, [rows]);

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="signers_json" value={signersJson} readOnly />

      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="title">Document title</Label>
        <Input
          id="title"
          name="title"
          required
          placeholder="Master Services Agreement — Acme Corp"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="file">PDF file</Label>
        <Input
          id="file"
          name="file"
          type="file"
          accept="application/pdf"
          required
        />
        <p className="text-xs text-muted-foreground">
          Files upload to the Supabase Storage bucket configured in README.
        </p>
      </div>

      <Separator />

      <div className="space-y-4">
        <div>
          <h3 className="font-display text-lg text-navy">Signers</h3>
          <p className="text-sm text-muted-foreground">
            Add one or more recipients. Invitations are stubbed to the server
            console until email is wired up.
          </p>
        </div>
        {rows.map((row, i) => (
          <div
            key={i}
            className="grid gap-4 rounded-lg border border-border/80 bg-card/50 p-4 sm:grid-cols-2"
          >
            <div className="space-y-2">
              <Label htmlFor={`email-${i}`}>Email</Label>
              <Input
                id={`email-${i}`}
                type="email"
                value={row.email}
                placeholder="signer@company.com"
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...next[i], email: e.target.value };
                  setRows(next);
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`name-${i}`}>Name (optional)</Label>
              <Input
                id={`name-${i}`}
                value={row.name}
                placeholder="Alex Morgan"
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...next[i], name: e.target.value };
                  setRows(next);
                }}
              />
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRows([...rows, { email: "", name: "" }])}
        >
          Add signer
        </Button>
      </div>

      <SubmitButton />
    </form>
  );
}
