const form = document.getElementById('food-form');
const submitButton = document.getElementById('submit-button');
const clearButton = document.getElementById('clear-button');
const statusBox = document.getElementById('status');
const resultsContainer = document.getElementById('results');
const cardTemplate = document.getElementById('restaurant-card-template');

function setStatus(message, type = 'info') {
  statusBox.className = `status-box ${type}`;
  statusBox.textContent = message;
}

function clearResults() {
  resultsContainer.innerHTML = '';
}

function createMetaPill(text) {
  const pill = document.createElement('span');
  pill.className = 'meta-pill';
  pill.textContent = text;
  return pill;
}

function renderRestaurants(restaurants) {
  clearResults();

  restaurants.forEach((restaurant, index) => {
    const fragment = cardTemplate.content.cloneNode(true);

    fragment.querySelector('.restaurant-name').textContent = restaurant.name || 'Unknown place';
    fragment.querySelector('.restaurant-rank').textContent = `#${index + 1}`;
    fragment.querySelector('.restaurant-address').textContent = restaurant.address || 'Address unavailable';
    fragment.querySelector('.restaurant-note').textContent = restaurant.note || 'Picked based on your selected filters.';

    const metaContainer = fragment.querySelector('.restaurant-meta');

    if (restaurant.rating !== null && restaurant.rating !== undefined) {
      metaContainer.appendChild(createMetaPill(`⭐ ${restaurant.rating}`));
    }

    if (restaurant.priceLevelLabel) {
      metaContainer.appendChild(createMetaPill(restaurant.priceLevelLabel));
    }

    if (restaurant.typesSummary) {
      metaContainer.appendChild(createMetaPill(restaurant.typesSummary));
    }

    const mapLink = fragment.querySelector('.map-link');
    mapLink.href = restaurant.mapsUrl;

    resultsContainer.appendChild(fragment);
  });
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const formData = new FormData(form);
  const payload = {
    location: formData.get('location'),
    budget: formData.get('budget'),
    cuisine: formData.get('cuisine'),
    mood: formData.get('mood')
  };

  clearResults();
  setStatus('Finding places for you...', 'info');
  submitButton.disabled = true;

  try {
    const response = await fetch('/api/recommend', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong while fetching recommendations.');
    }

    if (!Array.isArray(data.restaurants) || data.restaurants.length === 0) {
      setStatus('No matching restaurants were found. Try changing your filters a little.', 'error');
      return;
    }

    renderRestaurants(data.restaurants);
    setStatus(`Found ${data.restaurants.length} real restaurant suggestions.`, 'success');
  } catch (error) {
    console.error(error);
    setStatus(error.message || 'Unexpected error occurred.', 'error');
  } finally {
    submitButton.disabled = false;
  }
}

function handleClear() {
  form.reset();
  clearResults();
  setStatus('Filters cleared. Pick your filters and tap Find me food.', 'info');
}

form.addEventListener('submit', handleFormSubmit);
clearButton.addEventListener('click', handleClear);
