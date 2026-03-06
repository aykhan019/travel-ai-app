import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "travel-ai-backend",
    timestamp: new Date().toISOString(),
  });
}
