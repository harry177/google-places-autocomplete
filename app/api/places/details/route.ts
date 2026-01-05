import { NextResponse } from "next/server";
import { googlePlaceDetails } from "../../external";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const placeId = searchParams.get("placeId");
  const sessionToken = searchParams.get("sessionToken") ?? undefined;

  if (!placeId) {
    return NextResponse.json({ error: "placeId is required" }, { status: 400 });
  }

  const result = await googlePlaceDetails({ placeId, sessionToken });

  if (!result.ok) {
    return NextResponse.json(result.data ?? { error: "Google error" }, {
      status: result.status,
    });
  }

  return NextResponse.json(result.data);
}
