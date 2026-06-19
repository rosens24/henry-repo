export const websiteStatuses = [
  "unknown",
  "no_website",
  "has_website",
  "broken_website",
  "outdated_website",
  "slow_website",
  "mobile_bad",
  "good_website",
] as const;

export const callStatuses = [
  "new",
  "not_called",
  "called_no_answer",
  "voicemail_left",
  "wrong_number",
  "contacted",
  "interested",
  "not_interested",
  "follow_up",
  "demo_booked",
  "proposal_sent",
  "closed_won",
  "closed_lost",
  "do_not_call",
] as const;

export const leadRoles = ["owner", "admin", "caller", "viewer"] as const;

export const csvTemplateHeaders = [
  "business_name",
  "phone",
  "email",
  "website_url",
  "website_status",
  "industry",
  "state",
  "city",
  "zip",
  "address",
  "source",
  "source_url",
  "last_verified_at",
] as const;

export const leadEngineLimits = {
  csvMaxBytes: 1_000_000,
  csvMaxRows: 1_000,
  noteMaxLength: 4_000,
  exportMaxRows: 2_500,
} as const;
