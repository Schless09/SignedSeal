"use client";

import { useState } from "react";

import { completeSigning } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Props = {
  token: string;
  documentTitle: string;
  signerEmail: string;
  signerName: string | null;
  alreadySigned: boolean;
};

export function SignForm({
  token,
  documentTitle,
  signerEmail,
  signerName,
  alreadySigned,
}: Props) {
  const [signature, setSignature] = useState(signerName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await completeSigning(token, signature);
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSuccess(true);
  }

  if (alreadySigned || success) {
    return (
      <Card className="border-border/80 shadow-md">
        <CardHeader>
          <CardTitle className="font-display text-2xl">You are all set</CardTitle>
          <CardDescription>
            Your signature has been recorded for{" "}
            <span className="font-medium text-foreground">{documentTitle}</span>
            .
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="border-border/80 shadow-md">
      <CardHeader>
        <CardTitle className="font-display text-2xl">Sign document</CardTitle>
        <CardDescription>
          You are signing as{" "}
          <span className="font-medium text-foreground">{signerEmail}</span>.
        </CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border/60 bg-secondary/40 px-4 py-3 text-sm">
            <p className="text-muted-foreground">Document</p>
            <p className="font-medium text-foreground">{documentTitle}</p>
          </div>
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="signature">Type your full name to sign</Label>
            <Input
              id="signature"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Jordan Lee"
              autoComplete="name"
              required
            />
            <p className="text-xs text-muted-foreground">
              Typed signatures are a UI stub—wire eIDAS / UETA flows before
              production use.
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" variant="accent" disabled={loading}>
            {loading ? "Submitting…" : "Accept and sign"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
