function getBudgetHints(budget) {
  switch (budget) {
    case 'cheap':
      return {
        textHint: 'budget-friendly cheap affordable',
        allowedPriceLevels: ['PRICE_LEVEL_INEXPENSIVE']
      };
    case 'mid-range':
      return {
        textHint: 'mid-range casual',
        allowedPriceLevels: ['PRICE_LEVEL_MODERATE']
      };
    case 'splurge':
      return {
        textHint: 'premium upscale nice dining',
        allowedPriceLevels: ['PRICE_LEVEL_EXPENSIVE', 'PRICE_LEVEL_VERY_EXPENSIVE']
      };
    default:
      return {
        textHint: '',
        allowedPriceLevels: []
      };
  }
}

function buildTextQuery({ location, budget, cuisine, mood }) {
  const budgetHints = getBudgetHints(budget);
  const cuisinePart = cuisine && cuisine !== 'Any' ? cuisine : 'restaurant';

  return [
    mood,
    budgetHints.textHint,
    cuisinePart,
    'restaurant',
    'near',
    location,
    'Singapore'
  ]
    .filter(Boolean)
    .join(' ');
}

function convertPriceLevelToLabel(priceLevel) {
  const labels = {
    PRICE_LEVEL_FREE: 'Free',
    PRICE_LEVEL_INEXPENSIVE: '$',
    PRICE_LEVEL_MODERATE: '$$',
    PRICE_LEVEL_EXPENSIVE: '$$$',
    PRICE_LEVEL_VERY_EXPENSIVE: '$$$$'
  };

  return labels[priceLevel] || '';
}

function mapsUrlFor(place) {
  if (place.googleMapsUri) {
    return place.googleMapsUri;
  }

  const query = encodeURIComponent(`${place.displayName?.text || ''} ${place.formattedAddress || ''}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function normalizeRestaurant(place, index, filters) {
  const primaryTypes = Array.isArray(place.types)
    ? place.types
        .filter(type => !['establishment', 'food', 'point_of_interest'].includes(type))
        .slice(0, 2)
        .map(type => type.replaceAll('_', ' '))
        .join(' • ')
    : '';

  return {
    id: place.id || `restaurant-${index}`,
    name: place.displayName?.text || 'Unknown place',
    address: place.formattedAddress || 'Address unavailable',
    rating: place.rating ?? null,
    priceLevelLabel: convertPriceLevelToLabel(place.priceLevel),
    typesSummary: primaryTypes,
    mapsUrl: mapsUrlFor(place),
    note: `Good for ${filters.mood} around ${filters.location}.`
  };
}

function passesBudgetFilter(place, budget) {
  const { allowedPriceLevels } = getBudgetHints(budget);

  if (allowedPriceLevels.length === 0) {
    return true;
  }

  if (!place.priceLevel) {
    return true;
  }

  return allowedPriceLevels.includes(place.priceLevel);
}

function sortPlaces(places) {
  return [...places].sort((a, b) => {
    const ratingA = a.rating ?? 0;
    const ratingB = b.rating ?? 0;

    if (ratingB !== ratingA) {
      return ratingB - ratingA;
    }

    const reviewsA = a.userRatingCount ?? 0;
    const reviewsB = b.userRatingCount ?? 0;
    return reviewsB - reviewsA;
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const { location, budget, cuisine, mood } = req.body || {};

  if (!location || !budget || !cuisine || !mood) {
    return res.status(400).json({ error: 'Missing one or more filters.' });
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'Server is missing GOOGLE_PLACES_API_KEY environment variable.'
    });
  }

  const textQuery = buildTextQuery({ location, budget, cuisine, mood });

  try {
    const googleResponse = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': [
          'places.id',
          'places.displayName',
          'places.formattedAddress',
          'places.rating',
          'places.userRatingCount',
          'places.priceLevel',
          'places.googleMapsUri',
          'places.types'
        ].join(',')
      },
      body: JSON.stringify({
        textQuery,
        maxResultCount: 10,
        includedType: 'restaurant',
        languageCode: 'en'
      })
    });

    const googleData = await googleResponse.json();

    if (!googleResponse.ok) {
      return res.status(googleResponse.status).json({
        error: googleData?.error?.message || 'Google Places API request failed.',
        details: googleData
      });
    }

    const rawPlaces = Array.isArray(googleData.places) ? googleData.places : [];

    const filteredPlaces = rawPlaces.filter(place => passesBudgetFilter(place, budget));
    const sortedPlaces = sortPlaces(filteredPlaces);
    const topPlaces = sortedPlaces.slice(0, 5);

    const restaurants = topPlaces.map((place, index) => normalizeRestaurant(place, index, {
      location,
      mood
    }));

    return res.status(200).json({
      queryUsed: textQuery,
      restaurants
    });
  } catch (error) {
    console.error('recommend function failed', error);

    return res.status(500).json({
      error: 'Unexpected server error while calling Google Places.'
    });
  }
}
