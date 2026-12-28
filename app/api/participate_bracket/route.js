import { NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  getAuthenticatedAdmin,
} from "@/lib/supabase/auth";


export async function PATCH(request) {
  const { supabase, response } = await getAuthenticatedAdmin();

  if (response) {
    return response;
  }

  const body = await request.json();
  const { queenId, seasonId, bracket, merge } = body;

  if (!queenId) {
    return Response.json({ error: "Queen ID is required" }, { status: 400 });
  }

  if (!seasonId) {
    return Response.json({ error: "Season ID is required" }, { status: 400 });
  }

  if (!bracket) {
    return Response.json({ error: "Bracket is required" }, { status: 400 });
  }

  if (!merge) {
    return Response.json({ error: "Merge is required" }, { status: 400 });
  }

  const updates = {
    bracket: bracket,
    merge: merge
  };

  const { data, error: dbError } = await supabase
    .from("participate_bracket")
    .update(updates)
    .eq("season_id", seasonId)
    .eq("queen_id", queenId)
    .select()

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({
    success: true,
    data,
  });
}