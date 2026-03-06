import { NextRequest, NextResponse } from "next/server";
import { validateAuth, isErrorResponse } from "@/lib/auth/validate";
import { createServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { UserProfile, ApiError } from "@/types/api";

type ProfileRow = Database["public"]["Tables"]["user_profiles"]["Row"];

function toUserProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    homeCity: row.home_city,
    preferences: row.preferences ?? [],
    createdAt: row.created_at,
  };
}

export async function GET(req: NextRequest) {
  const authResult = await validateAuth(req);
  if (isErrorResponse(authResult)) return authResult;

  const token = req.headers.get("Authorization")!.slice(7);
  const supabase = createServerClient(token);

  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", authResult.id)
    .single();

  if (error || !data) {
    return NextResponse.json<ApiError>(
      { error: "Profile not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(toUserProfile(data as ProfileRow));
}

export async function PATCH(req: NextRequest) {
  const authResult = await validateAuth(req);
  if (isErrorResponse(authResult)) return authResult;

  let body: Partial<{ name: string; homeCity: string; preferences: string[] }>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.homeCity !== undefined) updates.home_city = body.homeCity;
  if (body.preferences !== undefined) updates.preferences = body.preferences;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json<ApiError>(
      { error: "No fields to update" },
      { status: 400 }
    );
  }

  const token = req.headers.get("Authorization")!.slice(7);
  const supabase = createServerClient(token);

  const { data, error } = await supabase
    .from("user_profiles")
    .update(updates)
    .eq("id", authResult.id)
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json<ApiError>(
      { error: "Failed to update profile", details: error?.message },
      { status: 500 }
    );
  }

  return NextResponse.json(toUserProfile(data as ProfileRow));
}
