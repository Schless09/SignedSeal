import { createClient } from "@/lib/supabase/server";

export async function insertAuditLog(
  documentId: string,
  action: string,
  actor: string,
) {
  const supabase = createClient();
  const { error } = await supabase.from("audit_log").insert({
    document_id: documentId,
    action,
    actor,
    timestamp: new Date().toISOString(),
  });
  if (error) {
    console.error("audit_log insert failed", error.message);
  }
}
