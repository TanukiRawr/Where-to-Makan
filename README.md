# Food Finder SG

A simple food finder app for Buona Vista / Holland Village built with plain HTML, CSS, JavaScript, and one Vercel serverless function.

## Project structure

- `index.html` -> page structure
- `style.css` -> page styling
- `script.js` -> browser logic
- `api/recommend.js` -> serverless backend on Vercel

## How it works

1. User picks location, budget, cuisine, and mood.
2. Frontend sends those filters to `/api/recommend`.
3. The Vercel backend calls Google Places Text Search.
4. The backend returns 5 places.
5. The frontend renders those places with Google Maps links.

## Environment variable

In Vercel, add:

`GOOGLE_PLACES_API_KEY`

## Local development

If you want local Vercel-style development:

1. Install Node.js
2. Install Vercel CLI
3. Run `vercel dev`

## Deployment

1. Push this folder to GitHub
2. Import the repo into Vercel
3. Add the environment variable
4. Deploy
