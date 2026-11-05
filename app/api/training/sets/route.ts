/**
 * GET    /api/training/sets?entry_id=<uuid>  — sets for one journal entry (own only)
 * POST   /api/training/sets                  — log one set (pilot-flag gated)
 * DELETE /api/training/sets?id=<uuid>         — remove one logged set (own only)
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient, isConfigured } from "@/lib/supabase/server";
import { dbSelect, dbInsert, dbDelete } from "@/lib/supabaseAdmin";
import { validateTrainingSet, type TrainingSet, type TrainingSetInput } from "@/lib/training";

const SET_SELECT =
  "id,training_entry_id,user_id,exercise,load_kg,sets,reps,rpe,bar_speed_mps,note,created_at,updated_at";

export async function GET(req: NextRequest) {
  if (!isConfigured) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const entryId = new URL(req.url).searchParams.get("entry_id");
  if (!entryId) return NextResponse.json({ error: "entry_id is required" }, { status: 400 });

  const rows = await dbSelect<TrainingSet>("training_sets", {
    user_id: `eq.${user.id}`,
    training_entry_id: `eq.${entryId}`,
    select: SET_SELECT,
    order: "created_at.asc",
  });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  if (!isConfigured) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Pilot-flag gate — set logging is off unless an admin turned it on for this athlete.
  const profileRows = await dbSelect<{ set_logging_pilot: boolean | null }>("profiles", {
    id: `eq.${user.id}`,
    select: "set_logging_pilot",
  });
  if (!profileRows[0]?.set_logging_pilot) {
    return NextResponse.json({ error: "Set logging is not enabled for this account" }, { status: 403 });
  }

  let body: TrainingSetInput;
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const validationError = validateTrainingSet(body);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  // Ownership: the journal entry being attached to must belong to this user.
  const entryRows = await dbSelect<{ id: string }>("training_entries", {
    id: `eq.${body.training_entry_id}`,
    user_id: `eq.${user.id}`,
    select: "id",
  });
  if (!entryRows.length) {
    return NextResponse.json({ error: "Journal entry not found" }, { status: 404 });
  }

  const inserted = await dbInsert("training_sets", {
    training_entry_id: body.training_entry_id,
    user_id: user.id,
    exercise: body.exercise.trim(),
    load_kg: body.load_kg ?? null,
    sets: body.sets ?? 1,
    reps: body.reps,
    rpe: body.rpe ?? null,
    bar_speed_mps: body.bar_speed_mps ?? null,
    note: body.note?.trim() || null,
  });
  if (!inserted) return NextResponse.json({ error: "Save failed" }, { status: 500 });

  return NextResponse.json({ ok: true, id: inserted.id });
}

export async function DELETE(req: NextRequest) {
  if (!isConfigured) return NextResponse.json({ error: "Auth not configured" }, { status: 503 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const ownRows = await dbSelect<{ id: string }>("training_sets", {
    id: `eq.${id}`,
    user_id: `eq.${user.id}`,
    select: "id",
  });
  if (!ownRows.length) return NextResponse.json({ error: "Set not found" }, { status: 404 });

  const ok = await dbDelete("training_sets", { id });
  if (!ok) return NextResponse.json({ error: "Delete failed" }, { status: 500 });

  return NextResponse.json({ ok: true });
}
