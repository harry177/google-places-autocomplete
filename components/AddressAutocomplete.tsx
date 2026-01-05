"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { normalizePlaceAddress, type NormalizedAddress } from "../lib/address";
import { Field } from "./Field";

type Suggestion = {
  placePrediction?: {
    placeId: string;
    text?: { text: string };
    structuredFormat?: {
      mainText?: { text: string };
      secondaryText?: { text: string };
    };
  };
};

export function AddressAutocomplete() {
  const [query, setQuery] = useState("");
  const [sessionToken, setSessionToken] = useState<string>("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasPicked, setHasPicked] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rawPlace, setRawPlace] = useState<any>(null);
  const [normalized, setNormalized] = useState<NormalizedAddress | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const canSearch =
    query.trim().length >= 3 && Boolean(sessionToken) && !hasPicked;

  useEffect(() => {
    setSessionToken(uuidv4());
  }, []);

  useEffect(() => {
    if (!canSearch) {
      setSuggestions([]);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/places/autocomplete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            input: query,
            sessionToken,
            languageCode: "en",
          }),
        });

        const data = await res.json();
        if (!controller.signal.aborted) {
          setSuggestions(
            Array.isArray(data?.suggestions) ? data.suggestions : []
          );
        }
      } catch {
        if (!controller.signal.aborted) setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => clearTimeout(t);
  }, [query, canSearch, sessionToken]);

  const items = useMemo(() => {
    return suggestions
      .map((s) => s.placePrediction)
      .filter(Boolean)
      .map((p) => {
        const label =
          p?.text?.text ??
          [
            p?.structuredFormat?.mainText?.text,
            p?.structuredFormat?.secondaryText?.text,
          ]
            .filter(Boolean)
            .join(", ");
        return { placeId: p!.placeId, label };
      });
  }, [suggestions]);

  async function onPick(placeId: string, label: string) {
    setHasPicked(true);
    setQuery(label);
    setSuggestions([]);

    const res = await fetch(
      `/api/places/details?placeId=${encodeURIComponent(
        placeId
      )}&sessionToken=${encodeURIComponent(sessionToken)}`
    );
    const place = await res.json();

    setRawPlace(place);
    setNormalized(normalizePlaceAddress(place));

    // новая сессия для следующего поиска
    setSessionToken(uuidv4());
  }

  function onReset() {
    setHasPicked(false);
    setQuery("");
    setSuggestions([]);
    setRawPlace(null);
    setNormalized(null);
    setSessionToken(uuidv4());
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                Google Places Autocomplete
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Введите адрес, выберите подсказку и получите разбивку на поля.
              </p>
            </div>

            <button
              onClick={onReset}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              type="button"
            >
              Reset
            </button>
          </div>

          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-gray-800">
              Address
            </label>

            <div className="relative">
              <input
                value={query}
                onChange={(e) => {
                  setHasPicked(false);
                  setQuery(e.target.value);
                }}
                placeholder="Start typing address…"
                className="
                  w-full rounded-xl border border-gray-300
                  px-4 py-3 text-gray-900
                  placeholder:text-gray-400
                  focus:outline-none focus:ring-2 focus:ring-gray-900/20
                "
              />

              <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                {loading ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-800" />
                ) : null}
              </div>

              {items.length > 0 && (
                <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                  <ul className="max-h-72 overflow-auto">
                    {items.map((it) => (
                      <li key={it.placeId}>
                        <button
                          onClick={() => onPick(it.placeId, it.label)}
                          className="w-full px-4 py-2.5 text-left text-sm text-gray-800 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                          type="button"
                        >
                          {it.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <p className="mt-2 text-xs text-gray-500">
              Подсказки появляются с 3+ символов. Session token используется для
              одной цепочки: autocomplete → выбор → details, затем обновляется.
            </p>
          </div>

          <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <div className="text-xs font-medium text-gray-600">
              Session token
            </div>
            <div className="mt-2 break-all font-mono text-xs text-gray-800">
              {sessionToken}
            </div>
          </div>

          {normalized && (
            <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="text-base font-semibold text-gray-900">
                Parsed address
              </h2>

              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <Field label="Country" value={normalized.country} />
                <Field label="ZIP" value={normalized.zip} />
                <Field label="State" value={normalized.state} />
                <Field label="City" value={normalized.city} />
                <Field label="Street 1" value={normalized.street1} />
                <Field label="Street 2" value={normalized.street2} />
              </div>

              <div className="mt-4 rounded-xl bg-gray-50 p-3">
                <div className="text-xs font-medium text-gray-600">As JSON</div>
                <pre className="mt-2 whitespace-pre-wrap text-xs text-gray-800">
                  {JSON.stringify(normalized, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {rawPlace && (
            <details className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
              <summary className="cursor-pointer text-sm font-medium text-gray-800">
                Raw Place Details JSON
              </summary>
              <pre className="mt-3 whitespace-pre-wrap text-xs text-gray-800">
                {JSON.stringify(rawPlace, null, 2)}
              </pre>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
