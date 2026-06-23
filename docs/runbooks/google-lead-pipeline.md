# Google lead-to-Sheet pipeline

HENRY IV uses supported Google APIs rather than automating or scraping Google Maps pages.

## Data flow

1. The operator supplies a city, state, industry, and a result limit in the Lead Engine.
2. The server calls Google Places Text Search with a restricted field mask.
3. An owned website returned by Places is classified as `found`.
4. Missing websites and directory/social URLs are classified as `needs_review`; they are never silently claimed to be definitive.
5. Candidate rows are deduplicated against the target Sheet by Google Place ID, with business/phone/address as a fallback.
6. New candidates are appended using raw cell values. Existing rows are not overwritten.

## Google setup

Create a Google Cloud project and enable:

- Places API (New)
- Google Sheets API

Create a restricted Places API key. Restrict it to the Places API and to the production server addresses where practical.

Create a service account for Sheets. Create or select a Google Sheet, add an empty tab named `Leads`, and share that Sheet with the service-account email as an editor. The application does not create Sheets in a personal Drive.

Set these values in the local or deployment environment, never in chat or source control:

```dotenv
GOOGLE_PLACES_API_KEY=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=
GOOGLE_SHEET_TAB=Leads
```

The spreadsheet ID is the value between `/d/` and `/edit` in its URL.

## Sheet schema

The target tab must be empty or have these exact columns in row 1:

`Business Name`, `Phone`, `Address`, `City`, `State`, `Industry`, `Website Status`, `Website URL`, `Notes`, `Call Status`, `Completed`, `Last Contacted`, `Source`, `Timestamp`, `Confidence Score`, `Google Place ID`, `Search Run ID`.

The application initializes this header on an empty tab. It fails closed when an existing header is incompatible.

## Run locally

```powershell
npm run dev
```

Open `http://localhost:3000`, select **Lead engine**, enter the market, and run the search. Leave **Append qualified candidates** selected to write to the configured Sheet. The live result displays discovered, eligible, appended, and duplicate counts.

## Safety and operational limits

- Search is limited to 20 Places results per operator action.
- The server uses timeouts and the platform write-rate limit.
- Facebook, Yelp, Angi, Thumbtack, social profiles, and directory pages do not count as owned websites.
- Missing `websiteUri` is a strong prospecting signal, not proof. Those records remain `needs_review` until independently reviewed.
- CAPTCHAs, login walls, and protected Google UI are never automated.
- Sheet access is limited to Sheets explicitly shared with the configured service account.
- Google API usage can incur charges. Configure quotas and billing alerts in Google Cloud.
