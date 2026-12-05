import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
  } catch {
    // Sign-out errors should still clear client state gracefully
  }

  return NextResponse.json({ signedOut: true }, { status: 200 });
}
