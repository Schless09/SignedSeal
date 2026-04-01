"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { insertAuditLog } from "@/lib/audit";
import { createClient } from "@/lib/supabase/server";
import type { DocumentStatus } from "@/types";

export type CreateDocumentState = {
  error?: string;
};

export async function createDocument(
  _prev: CreateDocumentState,
  formData: FormData,
): Promise<CreateDocumentState> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in." };
  }

  const title = (formData.get("title") as string)?.trim();
  const file = formData.get("file") as File | null;
  const signersRaw = (formData.get("signers_json") as string) || "[]";

  let signers: { email: string; name: string }[];
  try {
    signers = JSON.parse(signersRaw) as { email: string; name: string }[];
  } catch {
    return { error: "Invalid signers payload." };
  }

  if (!title) {
    return { error: "Title is required." };
  }
  if (!file || file.size === 0) {
    return { error: "Please upload a PDF file." };
  }
  if (file.type !== "application/pdf") {
    return { error: "Only PDF uploads are supported in this scaffold." };
  }

  const objectPath = `${user.id}/${randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(objectPath, file, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return {
      error: uploadError.message.includes("Bucket not found")
        ? 'Create a public or private "documents" storage bucket in Supabase (see README).'
        : uploadError.message,
    };
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("documents").getPublicUrl(objectPath);

  const status: DocumentStatus =
    signers.filter((s) => s.email?.trim()).length > 0 ? "pending" : "draft";

  const { data: doc, error: docError } = await supabase
    .from("documents")
    .insert({
      owner_id: user.id,
      title,
      status,
      file_url: publicUrl,
    })
    .select("id")
    .single();

  if (docError || !doc) {
    return { error: docError?.message ?? "Could not create document." };
  }

  const documentId = doc.id as string;

  await insertAuditLog(documentId, "document_created", user.email ?? user.id);

  const validSigners = signers.filter((s) => s.email?.trim());
  for (const s of validSigners) {
    const signingToken = randomUUID();
    const { error: signerError } = await supabase.from("signers").insert({
      document_id: documentId,
      email: s.email.trim(),
      name: s.name?.trim() || null,
      status: "pending",
      signing_token: signingToken,
    });
    if (signerError) {
      return { error: signerError.message };
    }
    console.log(
      "[SignedSeal invite stub] Send email to",
      s.email.trim(),
      "with signing link:",
      `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/sign/${signingToken}`,
    );
    await insertAuditLog(
      documentId,
      `signer_invited:${s.email.trim()}`,
      user.email ?? user.id,
    );
  }

  if (validSigners.length > 0) {
    await insertAuditLog(documentId, "document_sent_for_signature", user.email ?? user.id);
  }

  revalidatePath("/dashboard");
  redirect(`/documents/${documentId}`);
}
