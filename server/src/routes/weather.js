import { Router } from "express";

const router = Router();
const geocodingUrl = "https://geocoding-api.open-meteo.com/v1/search";
const forecastUrl = "https://api.open-meteo.com/v1/forecast";

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather provider returned ${response.status}.`);
  }
  return response.json();
}

async function getWeather(location) {
  const parameters = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
    timezone: "auto",
    forecast_days: "7"
  });
  const forecast = await fetchJson(`${forecastUrl}?${parameters}`);

  return {
    location: {
      name: location.name,
      country: location.country || "",
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: forecast.timezone
    },
    current: forecast.current,
    hourly: forecast.hourly,
    daily: forecast.daily
  };
}

router.get("/", async (request, response, next) => {
  try {
    const city = typeof request.query.city === "string" ? request.query.city.trim() : "";
    const latitude = Number(request.query.latitude);
    const longitude = Number(request.query.longitude);

    if (city) {
      const results = await fetchJson(
        `${geocodingUrl}?${new URLSearchParams({
          name: city,
          count: "1",
          language: "en",
          format: "json"
        })}`
      );
      const place = results.results?.[0];
      if (!place) {
        response.status(404).json({ message: `No location found for "${city}".` });
        return;
      }

      response.json(
        await getWeather({
          name: place.name,
          country: place.country,
          latitude: place.latitude,
          longitude: place.longitude
        })
      );
      return;
    }

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      response.json(
        await getWeather({
          name: "Your location",
          country: "",
          latitude,
          longitude
        })
      );
      return;
    }

    response.status(400).json({
      message: "Provide a city name or valid latitude and longitude."
    });
  } catch (error) {
    next(error);
  }
});

export default router;
