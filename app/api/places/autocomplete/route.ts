import { NextResponse } from "next/server";
import { googlePlacesAutocomplete } from "../../external";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);

  if (!body?.input || typeof body.input !== "string") {
    return NextResponse.json({ error: "input is required" }, { status: 400 });
  }

  const {
    input,
    sessionToken,
    languageCode = "en",
    regionCode,
  } = body as {
    input: string;
    sessionToken?: string;
    languageCode?: string;
    regionCode?: string;
  };

  const result = await googlePlacesAutocomplete({
    input,
    sessionToken,
    languageCode,
    regionCode,
    // Можно убрать, если режет релевантные варианты
    includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
  });

  if (!result.ok) {
    return NextResponse.json(result.data ?? { error: "Google error" }, {
      status: result.status,
    });
  }

  return NextResponse.json(result.data);
}
