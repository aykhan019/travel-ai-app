import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getAdminClient } from "@/lib/supabase/admin";
import type { AuthSignupRequest, ApiError } from "@/types/api";

export async function POST(req: NextRequest) {
  let body: AuthSignupRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { email, password, name } = body;

  if (!email?.trim() || !password || !name?.trim()) {
    return NextResponse.json<ApiError>(
      { error: "email, password, and name are required" },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json<ApiError>(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const supabase = createServerClient();
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (authError) {
    return NextResponse.json<ApiError>(
      { error: authError.message },
      { status: 400 }
    );
  }

  if (!authData.user) {
    return NextResponse.json<ApiError>(
      { error: "Signup succeeded but no user was returned" },
      { status: 500 }
    );
  }

  const admin = getAdminClient();
  const { error: profileError } = await admin.from("user_profiles").insert({
    id: authData.user.id,
    email: email.trim(),
    name: name.trim(),
    home_city: "",
    preferences: [],
  });

  if (profileError) {
    return NextResponse.json<ApiError>(
      { error: "Account created but profile insert failed", details: profileError.message },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      user: {
        id: authData.user.id,
        email: email.trim(),
        name: name.trim(),
      },
      session: authData.session,
    },
    { status: 201 }
  );
}
