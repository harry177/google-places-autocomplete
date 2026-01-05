/* eslint-disable @typescript-eslint/no-explicit-any */
const GOOGLE_PLACES_BASE = "https://places.googleapis.com/v1";

function requireGoogleApiKey() {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) throw new Error("Missing GOOGLE_MAPS_API_KEY");
  return key;
}

export type GooglePlacesResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: unknown; data?: unknown };

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text || null;
  }
}

/**
 * Places Autocomplete (New)
 */
export async function googlePlacesAutocomplete(payload: {
  input: string;
  sessionToken?: string;
  languageCode?: string;
  regionCode?: string;
  includedPrimaryTypes?: string[];
}) {
  const apiKey = requireGoogleApiKey();

  const res = await fetch(`${GOOGLE_PLACES_BASE}/places:autocomplete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = await safeJson(res);

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data,
      data,
    } as GooglePlacesResult<never>;
  }

  return { ok: true, status: res.status, data } as GooglePlacesResult<any>;
}

/**
 * Place Details (New)
 * FieldMask обязателен.
 */
export async function googlePlaceDetails(params: {
  placeId: string;
  sessionToken?: string;
  fieldMask?: string; // allow override
}) {
  const apiKey = requireGoogleApiKey();

  const fieldMask =
    params.fieldMask ?? "id,formattedAddress,addressComponents,postalAddress";

  const url = new URL(
    `${GOOGLE_PLACES_BASE}/places/${encodeURIComponent(params.placeId)}`
  );
  if (params.sessionToken)
    url.searchParams.set("sessionToken", params.sessionToken);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
    cache: "no-store",
  });

  const data = await safeJson(res);

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data,
      data,
    } as GooglePlacesResult<never>;
  }

  return { ok: true, status: res.status, data } as GooglePlacesResult<any>;
}
