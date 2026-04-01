export type DocumentStatus = "draft" | "pending" | "completed";

export type SignerStatus = "pending" | "signed" | "declined";

export type UserProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  title: string;
  status: DocumentStatus;
  created_at: string;
  file_url: string | null;
};

export type SignerRow = {
  id: string;
  document_id: string;
  email: string;
  name: string | null;
  signed_at: string | null;
  status: SignerStatus;
  signing_token: string;
};

export type AuditLogRow = {
  id: string;
  document_id: string;
  action: string;
  actor: string;
  timestamp: string;
};
