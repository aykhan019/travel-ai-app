import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { AuthLoginRequest, ApiError } from "@/types/api";

export async function POST(req: NextRequest) {
  let body: AuthLoginRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { email, password } = body;

  if (!email?.trim() || !password) {
    return NextResponse.json<ApiError>(
      { error: "email and password are required" },
      { status: 400 }
    );
  }

  const supabase = createServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return NextResponse.json<ApiError>(
      { error: error.message },
      { status: 401 }
    );
  }

  return NextResponse.json({
    user: {
      id: data.user.id,
      email: data.user.email,
    },
    session: data.session,
  });
}
