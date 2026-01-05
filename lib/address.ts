type AddressComponent = {
  longText?: string;
  shortText?: string;
  types?: string[];
};

type PostalAddress = {
  regionCode?: string;
  postalCode?: string;
  administrativeArea?: string; // state/region
  locality?: string; // city
  addressLines?: string[]; // street lines
};

export type NormalizedAddress = {
  country: string | null;
  zip: string | null;
  state: string | null;
  city: string | null;
  street1: string | null;
  street2: string | null;
};

function pick(
  components: AddressComponent[] | undefined,
  type: string,
  kind: "long" | "short" = "long"
) {
  const c = components?.find((x) => x.types?.includes(type));
  if (!c) return null;
  return kind === "short"
    ? c.shortText ?? c.longText ?? null
    : c.longText ?? c.shortText ?? null;
}

export function normalizePlaceAddress(place: {
  addressComponents?: AddressComponent[];
  postalAddress?: PostalAddress;
}): NormalizedAddress {
  const ac = place.addressComponents;
  const pa = place.postalAddress;

  const country = pick(ac, "country") ?? pa?.regionCode ?? null;
  const zip = pick(ac, "postal_code") ?? pa?.postalCode ?? null;

  const state =
    pick(ac, "administrative_area_level_1", "short") ??
    pick(ac, "administrative_area_level_1") ??
    pa?.administrativeArea ??
    null;

  const city =
    pick(ac, "locality") ??
    pick(ac, "postal_town") ??
    pick(ac, "administrative_area_level_2") ??
    pa?.locality ??
    null;

  const streetNumber = pick(ac, "street_number");
  const route = pick(ac, "route");
  const subpremise = pick(ac, "subpremise"); // apt/suite
  const premise = pick(ac, "premise");

  const street1FromComponents =
    [streetNumber, route].filter(Boolean).join(" ").trim() || (premise ?? null);

  const street1FromPostal = pa?.addressLines?.[0] ?? null;
  const street2FromPostal = pa?.addressLines?.[1] ?? null;

  return {
    country,
    zip,
    state,
    city,
    street1: street1FromComponents || street1FromPostal,
    street2: subpremise ?? street2FromPostal,
  };
}
