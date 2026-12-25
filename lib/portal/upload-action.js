"use server";

import { ownerKey, storePendingUpload } from "@/lib/portal/documents";
import { getCurrentUser } from "@/lib/portal/session";

// Uploads ONE file of an admission form while it is being filled in, so that no request goes
// over Vercel's 4.5 MB limit. Only a signed-in branch (or Head Office) can upload: the public
// registration form was retired, so nobody without a branch login can store a file. The server
// decides who owns the upload (never the browser).
// Returns { token } (sent with the form instead of the file) or { error }.
const KINDS = {
  branch: ["photo", "qualification_doc", "payment_proof", "signature", "id_proof"],
};
const LABELS = { branch: { photo: "Student photo" } };

export async function uploadDocumentAction(formData) {
  const context = String(formData.get("context") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (!KINDS[context]?.includes(kind)) return { error: "This file cannot be uploaded here." };

  const user = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please sign in again." };
  return storePendingUpload(ownerKey("branch", user.id), kind, formData.get("file"), LABELS[context]?.[kind]);
}
