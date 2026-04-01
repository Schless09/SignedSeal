"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export type SignResult = { error?: string; ok?: boolean };

export async function completeSigning(
  token: string,
  signature: string,
): Promise<SignResult> {
  const trimmed = signature.trim();
  if (!trimmed) {
    return { error: "Please type your name to sign." };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("complete_signing", {
    p_token: token,
    p_signature: trimmed,
  });

  if (error) {
    return { error: error.message };
  }

  if (
    data &&
    typeof data === "object" &&
    "document_id" in data &&
    data.document_id
  ) {
    revalidatePath(`/documents/${String(data.document_id)}`);
    revalidatePath("/dashboard");
  }

  return { ok: true };
}
