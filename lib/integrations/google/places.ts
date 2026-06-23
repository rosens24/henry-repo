import { classifyPlacesWebsite } from "@/lib/leads/website-classifier";
import type { GoogleLead } from "@/lib/leads/types";

type PlacesResponse = {
  places?: Array<{
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    nationalPhoneNumber?: string;
    websiteUri?: string;
    addressComponents?: Array<{ longText?: string; shortText?: string; types?: string[] }>;
  }>;
  error?: { message?: string };
};

function component(place: NonNullable<PlacesResponse["places"]>[number], type: string, short = false) {
  const item = place.addressComponents?.find((candidate) => candidate.types?.includes(type));
  return (short ? item?.shortText : item?.longText) ?? "";
}

export async function searchGooglePlaces(input: {
  city: string;
  state: string;
  industry: string;
  limit: number;
  runId: string;
}): Promise<GoogleLead[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_PLACES_API_KEY is not configured.");

  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.addressComponents",
    },
    body: JSON.stringify({
      textQuery: `${input.industry} in ${input.city}, ${input.state}`,
      pageSize: Math.min(input.limit, 20),
      languageCode: "en",
      regionCode: "US",
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await response.json() as PlacesResponse;
  if (!response.ok) throw new Error(payload.error?.message ?? `Google Places returned ${response.status}.`);

  const now = new Date().toISOString();
  return (payload.places ?? []).map((place) => {
    const classification = classifyPlacesWebsite(place.websiteUri);
    return {
      businessName: place.displayName?.text?.trim() || "Unknown business",
      phone: place.nationalPhoneNumber?.trim() || "",
      address: place.formattedAddress?.trim() || "",
      city: component(place, "locality") || input.city,
      state: component(place, "administrative_area_level_1", true) || input.state,
      industry: input.industry,
      websiteStatus: classification.status,
      websiteUrl: classification.websiteUrl,
      notes: classification.note,
      callStatus: "Not contacted",
      completed: false,
      lastContacted: "",
      source: "Google Places API",
      timestamp: now,
      confidenceScore: classification.confidence,
      googlePlaceId: place.id ?? "",
      searchRunId: input.runId,
    } satisfies GoogleLead;
  });
}
