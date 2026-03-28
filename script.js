const foodForm = document.getElementById('foodForm');
const resetButton = document.getElementById('resetButton');
const statusBox = document.getElementById('statusBox');
const loadingState = document.getElementById('loadingState');
const resultsContainer = document.getElementById('results');
const resultCount = document.getElementById('resultCount');
const summaryChips = document.getElementById('summaryChips');
const resultCardTemplate = document.getElementById('resultCardTemplate');

const fields = {
  location: document.getElementById('location'),
  budget: document.getElementById('budget'),
  cuisine: document.getElementById('cuisine'),
  mood: document.getElementById('mood'),
};

function updateSummaryChips() {
  const activeEntries = Object.entries(fields)
    .map(([key, element]) => ({
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
      value: element.value.trim(),
    }))
    .filter((entry) => entry.value);

  summaryChips.innerHTML = '';

  if (activeEntries.length === 0) {
    const emptyState = document.createElement('span');
    emptyState.className = 'summary-empty';
    emptyState.textContent = 'No filters selected yet.';
    summaryChips.appendChild(emptyState);
    return;
  }

  activeEntries.forEach((entry) => {
    const chip = document.createElement('span');
    chip.className = 'summary-chip';
    chip.textContent = `${entry.label}: ${entry.value}`;
    summaryChips.appendChild(chip);
  });
}

function setStatus(message, type = 'info') {
  statusBox.className = `status-box ${type}`;
  statusBox.innerHTML = message;
}

function setLoading(isLoading) {
  loadingState.classList.toggle('hidden', !isLoading);
  loadingState.setAttribute('aria-hidden', String(!isLoading));
}

function clearResults() {
  resultsContainer.innerHTML = '';
  resultCount.textContent = '0 places';
}

function buildDescription(place, filters) {
  const bits = [];

  if (filters.cuisine && filters.cuisine !== 'any') {
    bits.push(`${filters.cuisine} option`);
  }

  if (filters.mood) {
    bits.push(`${filters.mood} vibe`);
  }

  if (filters.budget) {
    bits.push(`${filters.budget} budget`);
  }

  if (place.primaryTypeDisplayName?.text) {
    bits.push(place.primaryTypeDisplayName.text);
  }

  if (bits.length === 0) {
    return 'A nearby place worth checking out.';
  }

  return `Good match for a ${bits.join(' • ')} search.`;
}

function createMetaPills(place) {
  const pills = [];

  if (place.priceLevel) {
    pills.push(place.priceLevel.replaceAll('_', ' '));
  }

  if (place.userRatingCount) {
    pills.push(`${place.userRatingCount} reviews`);
  }

  if (place.primaryTypeDisplayName?.text) {
    pills.push(place.primaryTypeDisplayName.text);
  }

  return pills;
}

function renderResults(places, filters) {
  clearResults();

  if (!places.length) {
    setStatus('No places found for that combination. Try a broader cuisine or mood.', 'error');
    return;
  }

  const fragment = document.createDocumentFragment();

  places.forEach((place, index) => {
    const card = resultCardTemplate.content.firstElementChild.cloneNode(true);
    const placeName = place.displayName?.text || place.name || 'Unnamed place';
    const address = place.formattedAddress || place.shortFormattedAddress || 'Address unavailable';
    const mapsUrl =
      place.googleMapsUri ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${placeName} ${address}`)}`;

    card.querySelector('.result-index').textContent = `Pick ${index + 1}`;
    card.querySelector('.result-name').textContent = placeName;
    card.querySelector('.result-address').textContent = address;
    card.querySelector('.result-description').textContent = buildDescription(place, filters);

    const ratingBadge = card.querySelector('.rating-badge');
    if (typeof place.rating === 'number') {
      ratingBadge.textContent = `★ ${place.rating.toFixed(1)}`;
      ratingBadge.classList.remove('hidden');
    }

    const metaContainer = card.querySelector('.result-meta');
    createMetaPills(place).forEach((pillText) => {
      const pill = document.createElement('span');
      pill.className = 'meta-pill';
      pill.textContent = pillText;
      metaContainer.appendChild(pill);
    });

    const mapsLink = card.querySelector('.maps-link');
    mapsLink.href = mapsUrl;

    fragment.appendChild(card);
  });

  resultsContainer.appendChild(fragment);
  resultCount.textContent = `${places.length} place${places.length === 1 ? '' : 's'}`;
  setStatus(`Found <strong>${places.length}</strong> place${places.length === 1 ? '' : 's'} for your current vibe.`, 'success');
}

function normaliseResponse(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload.places)) {
    return payload.places;
  }

  if (Array.isArray(payload.results)) {
    return payload.results;
  }

  if (Array.isArray(payload.recommendations)) {
    return payload.recommendations;
  }

  return [];
}

async function fetchRecommendations(filters) {
  const response = await fetch('/api/recommend', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(filters),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error('The server returned something unexpected.');
  }

  if (!response.ok) {
    throw new Error(payload.error || payload.message || 'Something went wrong while fetching recommendations.');
  }

  return normaliseResponse(payload);
}

foodForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const filters = {
    location: fields.location.value,
    budget: fields.budget.value,
    cuisine: fields.cuisine.value,
    mood: fields.mood.value,
  };

  setLoading(true);
  clearResults();
  setStatus('Searching for matching places...', 'info');

  try {
    const places = await fetchRecommendations(filters);
    renderResults(places, filters);
  } catch (error) {
    setStatus(error.message || 'Unable to get results right now.', 'error');
  } finally {
    setLoading(false);
  }
});

resetButton.addEventListener('click', () => {
  foodForm.reset();
  updateSummaryChips();
  clearResults();
  setStatus('Choose your filters and click <strong>Find me food</strong>.', 'info');
});

Object.values(fields).forEach((field) => {
  field.addEventListener('change', updateSummaryChips);
});

updateSummaryChips();
