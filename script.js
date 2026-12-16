const searchForm = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector("#search-button");
const statusMessage = document.querySelector("#status-message");
const weatherLocation = document.querySelector("#weather-location");
const weatherIcon = document.querySelector("#weather-icon");
const conditionText = document.querySelector("#condition-text");
const temperatureValue = document.querySelector("#temperature");
const humidityValue = document.querySelector("#humidity");
const windSpeedValue = document.querySelector("#wind-speed");
const dailyForecast = document.querySelector("#daily-forecast");
const hourlyForecast = document.querySelector("#hourly-forecast");
const unitToggle = document.querySelector("#unit-toggle");
const temperatureUnitLabel = document.querySelector("#temperature-unit");
const locationPicker = document.querySelector("#location-picker");
const locationSelect = document.querySelector("#location-select");
const chooseLocationButton = document.querySelector("#choose-location");
const recentSearches = document.querySelector("#recent-searches");
const recentList = document.querySelector("#recent-list");
const favoriteSearches = document.querySelector("#favorite-searches");
const favoriteList = document.querySelector("#favorite-list");
const favoriteToggle = document.querySelector("#favorite-toggle");
const themeToggle = document.querySelector("#theme-toggle");

let selectedTemperatureUnit = "celsius";
let latestWeatherData = null;
let matchingLocations = [];
let currentLocation = null;

function setTheme(theme) {
  const isDark = theme === "dark";
  document.body.dataset.theme = isDark ? "dark" : "light";
  themeToggle.textContent = isDark ? "Use light theme" : "Use dark theme";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

function getSavedTheme() {
  try {
    return localStorage.getItem("weatherTheme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function getWeatherBackground(code) {
  if (code <= 1) return "clear";
  if ([2, 3, 45, 48].includes(code)) return "cloudy";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  return "cloudy";
}

function formatLocationLabel(location) {
  return [...new Set([location.name, location.admin1, location.country].filter(Boolean))].join(", ");
}

function getFavoriteLocations() {
  try {
    const savedLocations = JSON.parse(localStorage.getItem("favoriteLocations")) ?? [];
    return Array.isArray(savedLocations) ? savedLocations : [];
  } catch {
    return [];
  }
}

function renderFavoriteLocations() {
  const locations = getFavoriteLocations();
  favoriteList.replaceChildren();
  favoriteSearches.hidden = locations.length === 0;

  locations.forEach((location, index) => {
    const listItem = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-city-button";
    button.dataset.favoriteIndex = String(index);
    button.textContent = formatLocationLabel(location);
    listItem.append(button);
    favoriteList.append(listItem);
  });
}

function updateFavoriteToggle() {
  if (!currentLocation) {
    favoriteToggle.hidden = true;
    return;
  }

  const isFavorite = getFavoriteLocations().some(
    (location) =>
      location.latitude === currentLocation.latitude &&
      location.longitude === currentLocation.longitude
  );
  favoriteToggle.hidden = false;
  favoriteToggle.setAttribute("aria-pressed", String(isFavorite));
  favoriteToggle.textContent = isFavorite
    ? "★ Remove from favorites"
    : "☆ Add to favorites";
}

function toggleCurrentFavorite() {
  if (!currentLocation) return;

  const favorites = getFavoriteLocations();
  const alreadySaved = favorites.some(
    (location) =>
      location.latitude === currentLocation.latitude &&
      location.longitude === currentLocation.longitude
  );
  const updatedFavorites = alreadySaved
    ? favorites.filter(
        (location) =>
          location.latitude !== currentLocation.latitude ||
          location.longitude !== currentLocation.longitude
      )
    : [
        {
          name: currentLocation.name,
          admin1: currentLocation.admin1,
          country: currentLocation.country,
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        },
        ...favorites,
      ];

  try {
    localStorage.setItem("favoriteLocations", JSON.stringify(updatedFavorites));
    renderFavoriteLocations();
    updateFavoriteToggle();
  } catch (error) {
    statusMessage.textContent = "We could not save your favorite city in this browser.";
    console.error(error);
  }
}

function getRecentLocations() {
  try {
    const savedLocations = JSON.parse(localStorage.getItem("recentLocations")) ?? [];
    return Array.isArray(savedLocations) ? savedLocations : [];
  } catch {
    return [];
  }
}

function renderRecentLocations() {
  const locations = getRecentLocations();
  recentList.replaceChildren();
  recentSearches.hidden = locations.length === 0;

  locations.forEach((location, index) => {
    const listItem = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-city-button";
    button.dataset.locationIndex = String(index);
    button.textContent = formatLocationLabel(location);
    listItem.append(button);
    recentList.append(listItem);
  });
}

function saveRecentLocation(location) {
  const savedLocation = {
    name: location.name,
    admin1: location.admin1,
    country: location.country,
    latitude: location.latitude,
    longitude: location.longitude,
  };
  const recentLocations = getRecentLocations().filter(
    (previousLocation) =>
      previousLocation.latitude !== location.latitude ||
      previousLocation.longitude !== location.longitude
  );
  recentLocations.unshift(savedLocation);

  try {
    localStorage.setItem("recentLocations", JSON.stringify(recentLocations.slice(0, 5)));
  } catch (error) {
    console.error("Could not save recent searches.", error);
  }

  renderRecentLocations();
}

function formatTemperature(celsius) {
  const temperature =
    selectedTemperatureUnit === "fahrenheit"
      ? (celsius * 9) / 5 + 32
      : celsius;

  return temperature.toFixed(1);
}

function getTemperatureUnitSymbol() {
  return selectedTemperatureUnit === "celsius" ? "°C" : "°F";
}

const weatherConditions = {
  0: { description: "Clear sky", icon: "☀️" },
  1: { description: "Mainly clear", icon: "🌤️" },
  2: { description: "Partly cloudy", icon: "⛅" },
  3: { description: "Overcast", icon: "☁️" },
  45: { description: "Fog", icon: "🌫️" },
  48: { description: "Depositing rime fog", icon: "🌫️" },
  51: { description: "Light drizzle", icon: "🌦️" },
  53: { description: "Moderate drizzle", icon: "🌦️" },
  55: { description: "Dense drizzle", icon: "🌧️" },
  56: { description: "Light freezing drizzle", icon: "🌧️" },
  57: { description: "Dense freezing drizzle", icon: "🌧️" },
  61: { description: "Slight rain", icon: "🌧️" },
  63: { description: "Moderate rain", icon: "🌧️" },
  65: { description: "Heavy rain", icon: "🌧️" },
  66: { description: "Light freezing rain", icon: "🌧️" },
  67: { description: "Heavy freezing rain", icon: "🌧️" },
  71: { description: "Slight snowfall", icon: "🌨️" },
  73: { description: "Moderate snowfall", icon: "🌨️" },
  75: { description: "Heavy snowfall", icon: "❄️" },
  77: { description: "Snow grains", icon: "❄️" },
  80: { description: "Slight rain showers", icon: "🌦️" },
  81: { description: "Moderate rain showers", icon: "🌧️" },
  82: { description: "Violent rain showers", icon: "🌧️" },
  85: { description: "Slight snow showers", icon: "🌨️" },
  86: { description: "Heavy snow showers", icon: "🌨️" },
  95: { description: "Thunderstorm", icon: "⛈️" },
  96: { description: "Thunderstorm with slight hail", icon: "⛈️" },
  97: { description: "Heavy thunderstorm", icon: "⛈️" },
  99: { description: "Thunderstorm with heavy hail", icon: "⛈️" },
};

function renderForecast(dailyWeather) {
  dailyForecast.replaceChildren();

  dailyWeather.time.forEach((date, index) => {
    const dayCard = document.createElement("article");
    dayCard.className = "forecast-day";

    const dateHeading = document.createElement("h3");
    dateHeading.textContent = new Date(`${date}T12:00:00`).toLocaleDateString(
      undefined,
      { weekday: "short", month: "short", day: "numeric" }
    );

    const condition = weatherConditions[dailyWeather.weather_code[index]] ?? {
      description: "Unknown conditions",
      icon: "❔",
    };
    const conditionLine = document.createElement("p");
    conditionLine.textContent = `${condition.icon} ${condition.description}`;

    const temperatures = document.createElement("p");
    temperatures.textContent =
      `High ${formatTemperature(dailyWeather.temperature_2m_max[index])}${getTemperatureUnitSymbol()} · ` +
      `Low ${formatTemperature(dailyWeather.temperature_2m_min[index])}${getTemperatureUnitSymbol()}`;

    dayCard.append(dateHeading, conditionLine, temperatures);
    dailyForecast.append(dayCard);
  });
}

function renderHourlyForecast(hourlyWeather) {
  hourlyForecast.replaceChildren();

  hourlyWeather.time.forEach((time, index) => {
    const hourCard = document.createElement("article");
    hourCard.className = "hourly-item";

    const timeLabel = document.createElement("h3");
    timeLabel.textContent = new Date(time).toLocaleTimeString(undefined, {
      hour: "numeric",
    });

    const condition = weatherConditions[hourlyWeather.weather_code[index]] ?? {
      description: "Unknown conditions",
      icon: "❔",
    };
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = condition.icon;

    const temperature = document.createElement("p");
    temperature.textContent =
      `${formatTemperature(hourlyWeather.temperature_2m[index])}${getTemperatureUnitSymbol()}`;

    const description = document.createElement("p");
    description.className = "visually-hidden";
    description.textContent = condition.description;

    hourCard.append(timeLabel, icon, temperature, description);
    hourlyForecast.append(hourCard);
  });
}

function showLocationChoices(locations) {
  matchingLocations = locations;
  locationSelect.replaceChildren();

  locations.forEach((location, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = formatLocationLabel(location);
    locationSelect.append(option);
  });

  locationPicker.hidden = false;
  statusMessage.textContent = "We found several places. Choose the right one.";
}

async function loadWeather(location) {
  searchButton.disabled = true;
  chooseLocationButton.disabled = true;
  latestWeatherData = null;
  currentLocation = null;
  delete document.body.dataset.weather;
  favoriteToggle.hidden = true;
  weatherLocation.textContent = "Loading weather...";
  dailyForecast.textContent = "Loading forecast...";
  hourlyForecast.textContent = "Loading hourly forecast...";
  statusMessage.textContent = `Getting current weather for ${location.name}...`;

  const weatherParameters = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "5",
    hourly: "temperature_2m,weather_code",
    forecast_hours: "24",
    timezone: "auto",
  });

  try {
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?${weatherParameters}`
    );

    if (!weatherResponse.ok) {
      throw new Error("The weather service could not complete the request.");
    }

    const weatherData = await weatherResponse.json();
    latestWeatherData = weatherData;
    currentLocation = location;
    const currentWeather = weatherData.current;
    document.body.dataset.weather = getWeatherBackground(currentWeather.weather_code);
    const condition = weatherConditions[currentWeather.weather_code] ?? {
      description: "Unknown conditions",
      icon: "❔",
    };

    weatherLocation.textContent = formatLocationLabel(location);
    weatherIcon.textContent = condition.icon;
    conditionText.textContent = `Condition: ${condition.description}`;
    temperatureValue.textContent = formatTemperature(currentWeather.temperature_2m);
    humidityValue.textContent = currentWeather.relative_humidity_2m;
    windSpeedValue.textContent = currentWeather.wind_speed_10m.toFixed(1);
    renderForecast(weatherData.daily);
    renderHourlyForecast(weatherData.hourly);
    saveRecentLocation(location);
    renderFavoriteLocations();
    updateFavoriteToggle();
    locationPicker.hidden = true;
    statusMessage.textContent = "Weather updated.";
  } catch (error) {
    statusMessage.textContent =
      "We could not get the weather. Please check your connection and try again.";
    weatherLocation.textContent = "Weather unavailable.";
    dailyForecast.textContent = "Forecast unavailable.";
    hourlyForecast.textContent = "Hourly forecast unavailable.";
    console.error(error);
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = "Search";
    chooseLocationButton.disabled = false;
  }
}

chooseLocationButton.addEventListener("click", () => {
  const location = matchingLocations[Number(locationSelect.value)];
  if (location) loadWeather(location);
});

recentList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-location-index]");
  if (!button) return;

  const location = getRecentLocations()[Number(button.dataset.locationIndex)];
  if (location) loadWeather(location);
});

favoriteList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-favorite-index]");
  if (!button) return;

  const location = getFavoriteLocations()[Number(button.dataset.favoriteIndex)];
  if (location) loadWeather(location);
});

favoriteToggle.addEventListener("click", toggleCurrentFavorite);

themeToggle.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
  setTheme(nextTheme);

  try {
    localStorage.setItem("weatherTheme", nextTheme);
  } catch (error) {
    console.warn("Could not save the theme preference.", error);
  }
});

unitToggle.addEventListener("click", () => {
  selectedTemperatureUnit =
    selectedTemperatureUnit === "celsius" ? "fahrenheit" : "celsius";
  unitToggle.textContent =
    selectedTemperatureUnit === "celsius" ? "Show °F" : "Show °C";
  temperatureUnitLabel.textContent = getTemperatureUnitSymbol();

  if (latestWeatherData) {
    temperatureValue.textContent = formatTemperature(
      latestWeatherData.current.temperature_2m
    );
    renderForecast(latestWeatherData.daily);
    renderHourlyForecast(latestWeatherData.hourly);
  }
});

renderRecentLocations();
renderFavoriteLocations();
setTheme(getSavedTheme());

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  latestWeatherData = null;
  locationPicker.hidden = true;
  matchingLocations = [];

  if (!city) {
    statusMessage.textContent = "Enter a city name before searching.";
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = "Searching...";
  weatherLocation.textContent = "Loading weather...";
  weatherIcon.textContent = "🌡️";
  conditionText.textContent = "Condition: —";
  temperatureValue.textContent = "—";
  humidityValue.textContent = "—";
  windSpeedValue.textContent = "—";
  dailyForecast.textContent = "Loading forecast...";
  hourlyForecast.textContent = "Loading hourly forecast...";

  const searchParameters = new URLSearchParams({
    name: city,
    count: "5",
    language: "en",
    format: "json",
  });

  statusMessage.textContent = `Looking up ${city}...`;

  try {
    const locationResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${searchParameters}`
    );

    if (!locationResponse.ok) {
      throw new Error("The location service could not complete the search.");
    }

    const locationData = await locationResponse.json();
    const locations = locationData.results ?? [];

    if (locations.length === 0) {
      statusMessage.textContent = `No matching city found for “${city}”.`;
      weatherLocation.textContent = "No city selected yet.";
      dailyForecast.textContent = "Search for a city to see the forecast.";
      hourlyForecast.textContent = "Search for a city to see the hourly forecast.";
      return;
    }
    if (locations.length > 1) {
      showLocationChoices(locations);
      return;
    }

    await loadWeather(locations[0]);
  } catch (error) {
    statusMessage.textContent =
      "We could not get the weather. Please check your connection and try again.";
    weatherLocation.textContent = "Weather unavailable.";
    dailyForecast.textContent = "Forecast unavailable.";
    hourlyForecast.textContent = "Hourly forecast unavailable.";
    console.error(error);
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = "Search";
  }
});
