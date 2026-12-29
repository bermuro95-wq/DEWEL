import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/require-role";
import { randomUUID } from "node:crypto";
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(["application/pdf", "image/jpeg", "image/png"]);
export async function POST(request: Request) {
  try {
    await requireRole("clinical_coordinator", "doctor", "nurse");
    const supabase = await createClient(); const form = await request.formData();
    const participantId = String(form.get("participant_id") || ""); const title = String(form.get("title") || "").trim(); const visibility = String(form.get("visibility") || "clinical_team"); const file = form.get("file");
    if (!participantId || !title || !(file instanceof File)) return NextResponse.json({ error: "Participant, title and file are required." }, { status: 400 });
    if (title.length > 160 || !["clinical_team", "participant_visible"].includes(visibility)) return NextResponse.json({ error: "Invalid document details." }, { status: 400 });
    if (!ALLOWED.has(file.type) || file.size < 1 || file.size > MAX_BYTES) return NextResponse.json({ error: "Only PDF, JPEG or PNG files up to 10 MB are accepted." }, { status: 400 });
    const { data: user } = await supabase.auth.getUser(); if (!user.user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const { data: participant, error: participantError } = await supabase.from("participants").select("id").eq("id", participantId).single();
    if (participantError || !participant) return NextResponse.json({ error: "Participant not found or access denied." }, { status: 404 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const validMagic = file.type === "application/pdf" ? bytes.subarray(0,5).toString() === "%PDF-" : file.type === "image/png" ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) : bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!validMagic) return NextResponse.json({ error: "The file content does not match its declared type." }, { status: 400 });
    const path = `${participantId}/${randomUUID()}`;
    const { error: uploadError } = await supabase.storage.from("dewel-medical-documents").upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 400 });
    const { error: metadataError } = await supabase.from("medical_documents").insert({ participant_id: participantId, uploaded_by: user.user.id, title, document_type: file.type, storage_path: path, file_name: file.name.slice(0,180), mime_type: file.type, file_size_bytes: file.size, visibility });
    if (metadataError) { await supabase.storage.from("dewel-medical-documents").remove([path]); return NextResponse.json({ error: metadataError.message }, { status: 400 }); }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 403 }); }
}
