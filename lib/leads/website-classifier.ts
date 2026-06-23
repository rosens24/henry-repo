import type { WebsiteStatus } from "@/lib/leads/types";

const DIRECTORY_HOSTS = new Set([
  "angi.com", "bbb.org", "facebook.com", "instagram.com", "linkedin.com",
  "mapquest.com", "nextdoor.com", "thumbtack.com", "tripadvisor.com", "yelp.com",
  "yellowpages.com", "youtube.com",
]);

function hostname(value: string) {
  try { return new URL(value).hostname.toLowerCase().replace(/^www\./, ""); }
  catch { return ""; }
}

export function isDirectoryUrl(value: string) {
  const host = hostname(value);
  return [...DIRECTORY_HOSTS].some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
}

export function classifyPlacesWebsite(websiteUri?: string): {
  status: WebsiteStatus;
  websiteUrl: string;
  confidence: number;
  note: string;
} {
  if (!websiteUri) {
    return {
      status: "needs_review",
      websiteUrl: "",
      confidence: 55,
      note: "Google Places returned no owned website. Verification is still required.",
    };
  }
  if (isDirectoryUrl(websiteUri)) {
    return {
      status: "needs_review",
      websiteUrl: websiteUri,
      confidence: 45,
      note: "The returned URL is a directory or social profile, not a confirmed owned website.",
    };
  }
  return {
    status: "found",
    websiteUrl: websiteUri,
    confidence: 95,
    note: "Owned website returned by Google Places.",
  };
}
