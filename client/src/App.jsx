import { useEffect, useMemo, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Clock3,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  LocateFixed,
  MapPin,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  Wind,
  X
} from "lucide-react";

const weatherDescriptions = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Heavy freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail"
};

function weatherLabel(code) {
  return weatherDescriptions[code] || "Weather unavailable";
}

function WeatherIcon({ code, size = 22, className = "" }) {
  const props = { size, strokeWidth: 1.8, className };
  if (code === 0 || code === 1) return <Sun {...props} />;
  if (code === 2 || code === 3) return <Cloud {...props} />;
  if (code === 45 || code === 48) return <CloudFog {...props} />;
  if (code >= 51 && code <= 57) return <CloudDrizzle {...props} />;
  if (code >= 61 && code <= 67) return <CloudRain {...props} />;
  if (code >= 71 && code <= 86) return <CloudSnow {...props} />;
  if (code >= 95) return <CloudLightning {...props} />;
  return <Sun {...props} />;
}

function degrees(value, unit) {
  return `${temperatureNumber(value, unit)}°`;
}

function temperatureNumber(value, unit) {
  const converted = unit === "F" ? (value * 9) / 5 + 32 : value;
  return Math.round(converted);
}

function shortTime(value) {
  const [hourText, minute] = value.slice(11, 16).split(":");
  const hour = Number(hourText);
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? "PM" : "AM"}`;
}

async function request(path, options) {
  const response = await fetch(path, options);
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(body?.message || "The request could not be completed.");
  return body;
}

function App() {
  const [weather, setWeather] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [cityInput, setCityInput] = useState("");
  const [unit, setUnit] = useState("C");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [favoriteMessage, setFavoriteMessage] = useState("");

  const loadWeather = async (query) => {
    setLoading(true);
    setError("");
    try {
      const result = await request(`/api/weather?${query}`);
      setWeather(result);
      setFavoriteMessage("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = async () => {
    try {
      setFavorites(await request("/api/favorites"));
    } catch (requestError) {
      setFavoriteMessage(requestError.message);
    }
  };

  useEffect(() => {
    void loadWeather("city=London");
    void loadFavorites();
  }, []);

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = useMemo(() => {
    if (!weather?.hourly) return [];
    const times = weather.hourly.time;
    let start = times.findIndex((time) => time >= weather.current.time.slice(0, 13));
    if (start < 0) start = 0;
    return times.slice(start, start + 8).map((time, index) => {
      const i = start + index;
      return {
        time,
        temperature: weather.hourly.temperature_2m[i],
        precipitation: weather.hourly.precipitation_probability[i],
        code: weather.hourly.weather_code[i]
      };
    });
  }, [weather]);

  const isFavorite = favorites.some(
    (favorite) =>
      favorite.latitude === weather?.location.latitude &&
      favorite.longitude === weather?.location.longitude
  );

  const handleSearch = (event) => {
    event.preventDefault();
    const city = cityInput.trim();
    if (!city) return;
    setCityInput("");
    void loadWeather(`city=${encodeURIComponent(city)}`);
  };

  const handleFavorite = async () => {
    if (!weather || saving) return;
    setSaving(true);
    setFavoriteMessage("");
    try {
      if (isFavorite) {
        const favorite = favorites.find(
          (item) =>
            item.latitude === weather.location.latitude &&
            item.longitude === weather.location.longitude
        );
        await request(`/api/favorites/${favorite._id}`, { method: "DELETE" });
        setFavorites((items) => items.filter((item) => item._id !== favorite._id));
      } else {
        const favorite = await request("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(weather.location)
        });
        setFavorites((items) =>
          items.some((item) => item._id === favorite._id) ? items : [...items, favorite]
        );
      }
    } catch (requestError) {
      setFavoriteMessage(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setError("Location access is not available in this browser.");
      return;
    }
    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        void loadWeather(`latitude=${coords.latitude}&longitude=${coords.longitude}`);
      },
      () => {
        setLoading(false);
        setError("Location permission was denied. You can search for a city instead.");
      }
    );
  };

  const formattedDate = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: weather?.location.timezone
  }).format(new Date());

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Weatherly home">
          <span className="brand-mark"><Sun size={21} /></span>
          <span>weather<span className="brand-light">ly</span></span>
        </a>
        <div className="topbar-right">
          <span className="live-status"><span /> Live weather</span>
          <div className="unit-toggle" aria-label="Temperature units">
            <button className={unit === "C" ? "selected" : ""} onClick={() => setUnit("C")}>°C</button>
            <span />
            <button className={unit === "F" ? "selected" : ""} onClick={() => setUnit("F")}>°F</button>
          </div>
          <button className="icon-button locate-button" onClick={handleLocate} aria-label="Use my location">
            <LocateFixed size={18} />
          </button>
        </div>
      </header>

      <div className="page-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">{formattedDate}</p>
            <h1>Weather Dashboard</h1>
            <p className="subheading">A little clarity for whatever today brings.</p>
          </div>
          <form className="search-form" onSubmit={handleSearch}>
            <Search size={18} />
            <input
              value={cityInput}
              onChange={(event) => setCityInput(event.target.value)}
              placeholder="Search any city..."
              aria-label="Search any city"
            />
            {cityInput && (
              <button type="button" className="clear-search" onClick={() => setCityInput("")} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
            <button className="search-submit" type="submit">Search</button>
          </form>
        </section>

        {error && (
          <div className="notice error-notice" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error"><X size={16} /></button>
          </div>
        )}

        <section className="dashboard-grid">
          <div className="main-column">
            <section className="current-card panel">
              {loading ? (
                <div className="loading-state"><span className="spinner" /> Finding your forecast...</div>
              ) : weather && current ? (
                <>
                  <div className="current-topline">
                    <div className="location-label"><MapPin size={15} /> Current weather</div>
                    <button
                      className={`save-button ${isFavorite ? "saved" : ""}`}
                      onClick={handleFavorite}
                      disabled={saving}
                      aria-label={isFavorite ? "Remove saved city" : "Save city"}
                      title={isFavorite ? "Remove from saved cities" : "Save this city"}
                    >
                      <Bookmark size={17} fill={isFavorite ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <div className="current-main">
                    <div className="current-copy">
                      <h2>{weather.location.name}</h2>
                      <p className="country-name">{weather.location.country || "Local forecast"}</p>
                      <div className="temperature">{temperatureNumber(current.temperature_2m, unit)}<span>°</span></div>
                      <p className="condition">{weatherLabel(current.weather_code)}</p>
                    </div>
                    <div className={`hero-weather-icon code-${current.weather_code}`}>
                      <WeatherIcon code={current.weather_code} size={104} />
                    </div>
                  </div>
                  <div className="current-footer">
                    <div><Thermometer size={17} /><span>Feels like <strong>{degrees(current.apparent_temperature, unit)}</strong></span></div>
                    <div><Droplets size={17} /><span>Humidity <strong>{current.relative_humidity_2m}%</strong></span></div>
                    <div><Wind size={17} /><span>Wind <strong>{Math.round(current.wind_speed_10m)} km/h</strong></span></div>
                  </div>
                </>
              ) : (
                <div className="empty-state">Search for a city to see its weather.</div>
              )}
            </section>

            <section className="panel forecast-panel">
              <div className="section-heading">
                <div><Clock3 size={17} /><h3>Today's forecast</h3></div>
                <span>Next 8 hours</span>
              </div>
              <div className="hourly-list">
                {hourly.map((hour, index) => (
                  <div className={`hour-item ${index === 0 ? "hour-now" : ""}`} key={hour.time}>
                    <span className="hour-time">{index === 0 ? "Now" : shortTime(hour.time)}</span>
                    <WeatherIcon code={hour.code} size={21} className="hour-icon" />
                    <strong>{degrees(hour.temperature, unit)}</strong>
                    <span className="hour-rain"><Droplets size={12} />{hour.precipitation ?? 0}%</span>
                  </div>
                ))}
                {!hourly.length && !loading && <p className="inline-empty">Hourly forecast will appear here.</p>}
              </div>
            </section>

            <section className="panel week-panel">
              <div className="section-heading">
                <div><CalendarDays size={17} /><h3>7-day forecast</h3></div>
                <span>Daily outlook</span>
              </div>
              <div className="week-list">
                {daily?.time.map((day, index) => (
                  <div className="day-row" key={day}>
                    <span className="day-name">{index === 0 ? "Today" : new Date(`${day}T12:00:00`).toLocaleDateString([], { weekday: "short" })}</span>
                    <div className="day-condition"><WeatherIcon code={daily.weather_code[index]} size={19} /><span>{weatherLabel(daily.weather_code[index])}</span></div>
                    <span className="day-rain"><Droplets size={13} />{daily.precipitation_probability_max[index] ?? 0}%</span>
                    <div className="day-temperatures">
                      <strong>{degrees(daily.temperature_2m_max[index], unit)}</strong>
                      <span className="temperature-track"><i /></span>
                      <span>{degrees(daily.temperature_2m_min[index], unit)}</span>
                    </div>
                  </div>
                ))}
                {!daily && !loading && <p className="inline-empty">The 7-day forecast will appear here.</p>}
              </div>
            </section>
          </div>

          <aside className="side-column">
            <section className="panel details-panel">
              <div className="section-heading">
                <div><Sun size={17} /><h3>Today's details</h3></div>
              </div>
              <div className="details-grid">
                <div className="detail-tile">
                  <span className="detail-label"><Sunrise size={15} /> Sunrise</span>
                  <strong>{daily?.sunrise?.[0] ? shortTime(daily.sunrise[0]) : "--"}</strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-label"><Sunset size={15} /> Sunset</span>
                  <strong>{daily?.sunset?.[0] ? shortTime(daily.sunset[0]) : "--"}</strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-label"><Sun size={15} /> UV index</span>
                  <strong>{daily?.uv_index_max?.[0] ?? "--"}<small className="detail-hint"> {daily ? "of 11" : ""}</small></strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-label"><Droplets size={15} /> Rain chance</span>
                  <strong>{daily?.precipitation_probability_max?.[0] ?? "--"}{daily ? "%" : ""}</strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-label"><Wind size={15} /> Wind direction</span>
                  <strong className="wind-direction">{current ? <><ArrowUp size={17} style={{ transform: `rotate(${current.wind_direction_10m}deg)` }} /> {current.wind_direction_10m}°</> : "--"}</strong>
                </div>
                <div className="detail-tile">
                  <span className="detail-label"><CloudDrizzle size={15} /> Precipitation</span>
                  <strong>{current?.precipitation ?? "--"}<small className="detail-hint"> mm</small></strong>
                </div>
              </div>
              <p className="detail-note">Live conditions, refreshed when you search.</p>
            </section>

            <section className="panel saved-panel">
              <div className="section-heading">
                <div><Bookmark size={17} /><h3>Saved places</h3></div>
                <span>{favorites.length} {favorites.length === 1 ? "place" : "places"}</span>
              </div>
              {favoriteMessage && <p className="favorite-message">{favoriteMessage}</p>}
              {favorites.length ? (
                <div className="saved-list">
                  {favorites.map((favorite) => (
                    <button
                      className="saved-place"
                      key={favorite._id}
                      onClick={() => void loadWeather(`latitude=${favorite.latitude}&longitude=${favorite.longitude}`)}
                    >
                      <span className="saved-place-icon"><MapPin size={16} /></span>
                      <span className="saved-place-copy"><strong>{favorite.name}</strong><small>{favorite.country || "Saved location"}</small></span>
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="saved-empty">
                  <span><Bookmark size={19} /></span>
                  <p>No saved places yet</p>
                  <small>Save a city to find its forecast faster.</small>
                </div>
              )}
              {weather && !isFavorite && (
                <button className="add-place-button" onClick={handleFavorite} disabled={saving}>
                  <span>+</span> Save {weather.location.name}
                </button>
              )}
            </section>

            <div className="source-note">
              <span className="source-sun"><Sun size={16} /></span>
              <p>Weather data by <strong>Open-Meteo</strong><br /><span>Free forecast data, made for everyone.</span></p>
            </div>
          </aside>
        </section>
        <footer className="page-footer">
          <span>Made for brighter days <Sun size={13} /></span>
          <span>Weather Dashboard <i /> Open-Meteo data</span>
        </footer>
      </div>
    </main>
  );
}

export default App;
