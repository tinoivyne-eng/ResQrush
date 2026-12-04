# ResQrush

AI-assisted emergency plumbing assistance and plumber matching for Zimbabwe.
Capstone project by Ivyne Tinotendaishe Gwasira, Uncommon.org.

Live demo: [your Vercel link]

## The problem

People with urgent plumbing problems (burst pipes, leaking pipes, blocked drains)
struggle to find an available, trustworthy plumber, and often do not know what is
safe to do while they wait.

## What it does

- Users sign up, report a plumbing problem, pin the location on Google Maps, and
  see reviewed safety guidance immediately.
- An AI service classifies the description into one of four problem types and
  flags possible electrical hazards. It never writes advice.
- Users see approved plumbers for their area, contact them by call or WhatsApp,
  and follow the request through Submitted, Plumber contacted, In progress,
  Completed.
- Plumbers register, choose the areas they serve, and manage assigned jobs.
- An administrator manually verifies plumbers, records exactly which checks were
  completed, and maintains the safety-guidance library.

## Tech stack

React (Create React App), Tailwind CSS, Supabase (PostgreSQL, Auth, Row Level
Security, Edge Functions), Google Maps JavaScript API, Google Gemini API, Vercel.

## Architecture

Browser (React) -> Supabase (database, auth, Row Level Security)
Browser -> Edge Function `classify-request` -> Gemini API
The Edge Function holds the AI key and the service-role key. Neither is ever
sent to the browser.

## Safety design

- All emergency instructions come from a reviewed library stored in the database.
  The AI only selects a category, so it cannot invent procedures.
- The AI's output is restricted to a fixed format and is validated on the server.
- Electrical warnings are also triggered by a keyword check that does not depend
  on the AI.
- If the database or the AI is unavailable, built-in safety guidance still shows.
- The platform only displays verification checks that an administrator actually
  recorded, and never claims a plumber is certified unless the qualification was
  confirmed.
- It does not promise response times or show arrival times.

## Privacy and security

- Row Level Security limits every table to the people allowed to see it.
- Only the problem description is sent to the AI service. Names, phone numbers,
  and coordinates are not.
- Plumbers can see a customer's contact details only while a job is active.
- Users cannot change their own role or a plumber's verification status.
- Secrets live in Supabase and Vercel settings, not in the code.

## Changes from the original proposal

- Coverage extended from Dzivarasekwa to cities and towns across Zimbabwe.
- Google Maps pin selection added for locations.
- Google Gemini used as the AI provider.
- Pilot verification is manual, and ID documents are reviewed outside the app.

## Known limitations

- Plumbers cannot decline a job in the app.
- No push notifications. Pages refresh periodically.
- Verification and job completion are self-reported or admin-recorded.
- No in-app ID upload and no payments.
- Safety guidance wording [has / has not] been reviewed by a qualified plumber
  and electrician: [names and dates].

## Testing summary

[Paste your results table from the final test, with screenshots.]

## Running locally

1. `npm install`
2. Create `.env` with REACT_APP_SUPABASE_URL, REACT_APP_SUPABASE_ANON_KEY,
   and REACT_APP_GOOGLE_MAPS_API_KEY.
3. `npm start`

## Future work

More services, live dispatch, notifications, payments, ratings, in-app document
upload, and a mobile app.
