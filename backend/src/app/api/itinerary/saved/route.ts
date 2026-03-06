import { NextRequest, NextResponse } from "next/server";
import { validateAuth, isErrorResponse } from "@/lib/auth/validate";
import { createServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { SavedItinerary, ApiError } from "@/types/api";
import type { ItineraryContract } from "@/types/itinerary";

type ItineraryRow = Database["public"]["Tables"]["saved_itineraries"]["Row"];

function toSavedItinerary(row: ItineraryRow): SavedItinerary {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    city: row.city,
    itineraryData: row.itinerary_data as unknown as ItineraryContract,
    createdAt: row.created_at,
  };
}

export async function GET(req: NextRequest) {
  const authResult = await validateAuth(req);
  if (isErrorResponse(authResult)) return authResult;

  const token = req.headers.get("Authorization")!.slice(7);
  const supabase = createServerClient(token);

  const { data, error } = await supabase
    .from("saved_itineraries")
    .select("*")
    .eq("user_id", authResult.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json<ApiError>(
      { error: "Failed to fetch itineraries", details: error.message },
      { status: 500 }
    );
  }

  const itineraries = ((data ?? []) as ItineraryRow[]).map(toSavedItinerary);
  return NextResponse.json(itineraries);
}

export async function POST(req: NextRequest) {
  const authResult = await validateAuth(req);
  if (isErrorResponse(authResult)) return authResult;

  let body: { title: string; city: string; itineraryData: ItineraryContract };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (!body.title?.trim() || !body.city?.trim() || !body.itineraryData) {
    return NextResponse.json<ApiError>(
      { error: "title, city, and itineraryData are required" },
      { status: 400 }
    );
  }

  const token = req.headers.get("Authorization")!.slice(7);
  const supabase = createServerClient(token);

  const { data, error } = await supabase
    .from("saved_itineraries")
    .insert({
      user_id: authResult.id,
      title: body.title.trim(),
      city: body.city.trim(),
      itinerary_data: body.itineraryData as unknown as Record<string, unknown>,
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json<ApiError>(
      { error: "Failed to save itinerary", details: error?.message },
      { status: 500 }
    );
  }

  return NextResponse.json(toSavedItinerary(data as ItineraryRow), {
    status: 201,
  });
}

export async function DELETE(req: NextRequest) {
  const authResult = await validateAuth(req);
  if (isErrorResponse(authResult)) return authResult;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json<ApiError>(
      { error: "id query parameter is required" },
      { status: 400 }
    );
  }

  const token = req.headers.get("Authorization")!.slice(7);
  const supabase = createServerClient(token);

  const { error } = await supabase
    .from("saved_itineraries")
    .delete()
    .eq("id", id)
    .eq("user_id", authResult.id);

  if (error) {
    return NextResponse.json<ApiError>(
      { error: "Failed to delete itinerary", details: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
