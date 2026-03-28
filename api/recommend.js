export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GOOGLE_PLACES_API_KEY in Vercel environment variables.' });
  }

  const { location, budget, cuisine, mood } = req.body || {};

  if (!location || !budget || !cuisine || !mood) {
    return res.status(400).json({ error: 'Please select location, budget, cuisine, and mood.' });
  }

  const budgetPhrases = {
    cheap: 'budget friendly under 20 SGD',
    'mid-range': 'mid range meal',
    'treat yourself': 'good quality higher end dining',
  };

  const moodPhrases = {
    casual: 'casual dining',
    cozy: 'cozy comfortable place',
    chill: 'relaxed chill hangout',
    'date night': 'date night place',
    'comfort food': 'comfort food',
    'quick bite': 'quick fast meal',
  };

  const textQuery = [
    cuisine === 'any' ? 'restaurant' : `${cuisine} restaurant`,
    location,
    'Singapore',
    budgetPhrases[budget] || budget,
    moodPhrases[mood] || mood,
  ].join(' ');

  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': [
          'places.displayName',
          'places.formattedAddress',
          'places.rating',
          'places.userRatingCount',
          'places.googleMapsUri',
          'places.priceLevel',
          'places.primaryTypeDisplayName',
          'places.shortFormattedAddress',
        ].join(','),
      },
      body: JSON.stringify({
        textQuery,
        pageSize: 5,
        regionCode: 'SG',
      }),
    });

    const payload = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: payload?.error?.message || 'Google Places request failed.',
      });
    }

    return res.status(200).json({
      places: payload.places || [],
    });
  } catch (error) {
    return res.status(500).json({
      error: 'Unable to contact Google Places right now.',
    });
  }
}
