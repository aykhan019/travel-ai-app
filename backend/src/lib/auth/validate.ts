import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import type { ApiError } from "@/types/api";

export interface AuthenticatedUser {
  id: string;
  email: string;
}

export async function validateAuth(
  req: NextRequest
): Promise<AuthenticatedUser | NextResponse<ApiError>> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Missing or invalid Authorization header" },
      { status: 401 }
    );
  }

  const token = authHeader.slice(7);
  const supabase = createServerClient(token);
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json(
      { error: "Invalid or expired token" },
      { status: 401 }
    );
  }

  return {
    id: data.user.id,
    email: data.user.email ?? "",
  };
}

export function isErrorResponse(
  result: AuthenticatedUser | NextResponse<ApiError>
): result is NextResponse<ApiError> {
  return result instanceof NextResponse;
}
