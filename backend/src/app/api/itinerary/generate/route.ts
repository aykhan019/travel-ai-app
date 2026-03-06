import { NextRequest, NextResponse } from "next/server";
import { generateOptimalRoute } from "@/lib/ai/routing-engine";
import { verifyAndEnrich } from "@/lib/ai/reality-check";
import type { GenerateRequest, GenerateResponse, ApiError } from "@/types/api";

export async function POST(req: NextRequest) {
  let body: GenerateRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json<ApiError>(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { places, city = "Paris", startTime = "9:00 AM" } = body;

  if (!places || !Array.isArray(places) || places.length < 2) {
    return NextResponse.json<ApiError>(
      { error: "At least 2 places are required to generate a route" },
      { status: 400 }
    );
  }

  for (const place of places) {
    if (
      !place.id ||
      !place.name ||
      !Array.isArray(place.coordinates) ||
      place.coordinates.length !== 2
    ) {
      return NextResponse.json<ApiError>(
        {
          error: `Invalid place data for "${place.name || place.id || "unknown"}"`,
          details: "Each place must have id, name, and coordinates [lng, lat]",
        },
        { status: 400 }
      );
    }
  }

  try {
    const llmOutput = await generateOptimalRoute(places, startTime, city);

    const { itinerary, warnings } = await verifyAndEnrich(llmOutput, city);

    const response: GenerateResponse = { itinerary, warnings };
    return NextResponse.json(response);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error during generation";

    console.error("[generate] Error:", message);

    return NextResponse.json<ApiError>(
      { error: "Failed to generate itinerary", details: message },
      { status: 500 }
    );
  }
}
