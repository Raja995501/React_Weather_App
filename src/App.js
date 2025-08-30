import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import logo from "./assets/logo.png";

const GEO_API = "https://nominatim.openstreetmap.org/search?format=json&q=";
const REVERSE_GEOCODE_API = "https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}";

const weatherBackgrounds = {
  0: "clear-bg",
  1: "partly-cloudy-bg",
  2: "partly-cloudy-bg",
  3: "partly-cloudy-bg",
  45: "fog-bg",
  48: "fog-bg",
  51: "rain-bg",
  53: "rain-bg",
  55: "rain-bg",
  61: "rain-bg",
  63: "rain-bg",
  65: "rain-bg",
  71: "snow-bg",
  73: "snow-bg",
  75: "snow-bg",
  80: "rain-bg",
  81: "rain-bg",
  82: "rain-bg",
  95: "thunderstorm-bg",
};

const weatherIcons = {
  0: "☀️",
  1: "🌤️",
  2: "⛅",
  3: "☁️",
  45: "🌫️",
  48: "🌫️",
  51: "🌦️",
  53: "🌦️",
  55: "🌧️",
  61: "🌧️",
  63: "🌧️",
  65: "🌧️",
  71: "❄️",
  73: "❄️",
  75: "❄️",
  80: "🌧️",
  81: "🌧️",
  82: "🌧️",
  95: "⛈️",
};

function getConditionText(code) {
  switch (code) {
    case 0: return "Clear";
    case 1:
    case 2:
    case 3: return "Partly Cloudy";
    case 45:
    case 48: return "Fog";
    case 51:
    case 53:
    case 55: return "Drizzle";
    case 61:
    case 63:
    case 65: return "Rain";
    case 71:
    case 73:
    case 75: return "Snow";
    case 80:
    case 81:
    case 82: return "Showers";
    case 95: return "Thunderstorm";
    default: return "Unknown";
  }
}

const extractLocalPlace = (displayName) => {
  if (!displayName) return "";
  const parts = displayName.split(",");
  if (parts.length === 0) return displayName;
  return parts[0].trim();
};

const fetchCityImage = async (cityName) => {
  if (!cityName) return null;
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(cityName)}&prop=pageimages&format=json&pithumbsize=400&origin=*`;
  try {
    const resp = await fetch(url);
    const data = await resp.json();
    const pages = data.query?.pages;
    if (!pages) return null;
    const page = Object.values(pages)[0];
    return page?.thumbnail?.source || null;
  } catch {
    return null;
  }
};

const RainAnimation = () => {
  const drops = [];
  for (let i = 0; i < 80; i++) {
    drops.push(
      <div
        key={i}
        className="rain-drop"
        style={{
          left: `${Math.random() * 100}vw`,
          animationDuration: `${0.5 + Math.random()}s`,
          animationDelay: `${Math.random() * 2}s`,
          opacity: 0.5 + Math.random() * 0.5,
        }}
      />
    );
  }
  return <>{drops}</>;
};

const SearchIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    height="26px"
    viewBox="0 0 24 24"
    width="26px"
    fill="#fff"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" stroke="#fff" strokeWidth="2" fill="none" />
    <line x1="16.5" y1="16.5" x2="21" y2="21" stroke="#fff" strokeWidth="2" />
  </svg>
);

const LoadingSpinner = () => (
  <div className="loading-spinner" aria-label="Loading">
    <div className="spinner" />
  </div>
);

function SunArc({ sunriseISO, sunsetISO }) {
  if (!sunriseISO || !sunsetISO) return null;
  const now = new Date();
  const sunrise = new Date(sunriseISO);
  const sunset = new Date(sunsetISO);
  const totalDayMs = sunset - sunrise;
  const elapsedMs = now - sunrise;
  let angle = 0;
  if (elapsedMs > 0 && totalDayMs > 0) {
    angle = Math.min(Math.max((elapsedMs / totalDayMs) * 180, 0), 180);
  }

  const radius = 80;
  const centerX = 100;
  const centerY = 90;
  const radian = (180 - angle) * (Math.PI / 180);
  const sunX = centerX + radius * Math.cos(radian);
  const sunY = centerY - radius * Math.sin(radian);

  return (
    <div className="sun-arc-container" aria-label="Sunrise and sunset arc">
      <svg width="220" height="120" viewBox="0 0 200 100" aria-hidden="true">
        <path
          d="M 20 90 A 80 80 0 0 1 180 90"
          fill="none"
          stroke="#f39c12"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle
          cx={sunX}
          cy={sunY}
          r="12"
          fill="#f1c40f"
          stroke="#e67e22"
          strokeWidth="3"
        />
        <text x="20" y="105" fontSize="12" fill="#d35400" fontWeight="700">
          {sunrise.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </text>
        <text x="180" y="105" fontSize="12" textAnchor="end" fill="#d35400" fontWeight="700">
          {sunset.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </text>
      </svg>
      <div className="sun-labels">
        <div>Sunrise</div>
        <div>Sunset</div>
      </div>
    </div>
  );
}

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [hourly, setHourly] = useState(null);
  const [daily, setDaily] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cityImage, setCityImage] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedHourIndex, setSelectedHourIndex] = useState(null);
  const [localPlaceName, setLocalPlaceName] = useState("");
  const [isDefaultLocation, setIsDefaultLocation] = useState(false);
  const [locationCoords, setLocationCoords] = useState(null);
  const fetchByCoordsRef = useRef(false);

  const fetchWeatherAndLocation = async (lat, lon) => {
    setLoading(true);
    setError("");
    setIsDefaultLocation(true);
    setLocationCoords({ lat, lon });

    const reverseGeoPromise = fetch(
      REVERSE_GEOCODE_API.replace("{lat}", lat).replace("{lon}", lon)
    ).then(res => res.json()).catch(() => null);

    const weatherPromise = fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,precipitation,weathercode&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,sunrise,sunset&timezone=auto`
    ).then(res => res.json());

    try {
      const [reverseGeoData, weatherData] = await Promise.all([reverseGeoPromise, weatherPromise]);

      const displayName = (reverseGeoData && reverseGeoData.display_name) || `Lat ${lat.toFixed(2)}, Lon ${lon.toFixed(2)}`;
      setLocalPlaceName(extractLocalPlace(displayName));

      if (weatherData && weatherData.current_weather) {
        setWeather({
          city: displayName,
          temperature: weatherData.current_weather.temperature,
          wind: weatherData.current_weather.windspeed,
          condition: weatherData.current_weather.weathercode,
        });
        setHourly(weatherData.hourly || null);
        setDaily(weatherData.daily || null);
        setSelectedDay(null);
        setSelectedHourIndex(null);
      } else {
        setError("Weather data not available.");
      }
    } catch {
      setError("Failed to fetch location or weather data.");
    }
    setLoading(false);
  };

  useEffect(() => {
    const storedLat = localStorage.getItem("lastLat");
    const storedLon = localStorage.getItem("lastLon");
    if (storedLat && storedLon) {
      fetchWeatherAndLocation(parseFloat(storedLat), parseFloat(storedLon));
    } else if (navigator.geolocation && !fetchByCoordsRef.current) {
      fetchByCoordsRef.current = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          localStorage.setItem("lastLat", lat);
          localStorage.setItem("lastLon", lon);
          fetchWeatherAndLocation(lat, lon);
        },
        () => {
          setError("Location access denied. You can still search for a city.");
          setLoading(false);
        }
      );
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cityName = weather?.city?.split(",")[0];
    if (cityName) {
      fetchCityImage(cityName).then(img => setCityImage(img));
    } else {
      setCityImage(null);
    }
  }, [weather]);

  const fetchWeather = async () => {
    if (!city.trim()) {
      setError("Please enter a city name.");
      return;
    }
    setError("");
    setWeather(null);
    setHourly(null);
    setDaily(null);
    setCityImage(null);
    setSelectedDay(null);
    setSelectedHourIndex(null);
    setLocalPlaceName("");
    setIsDefaultLocation(false);
    setLocationCoords(null);
    setLoading(true);
    fetchByCoordsRef.current = false;

    try {
      const geoRes = await fetch(GEO_API + encodeURIComponent(city));
      if (!geoRes.ok) {
        throw new Error(`Geocoding API responded with status ${geoRes.status}`);
      }
      const geoData = await geoRes.json();

      if (geoData.length === 0) {
        setError("City not found. Try again.");
        setLoading(false);
        return;
      }

      const lat = geoData[0].lat;
      const lon = geoData[0].lon;
      const displayName = geoData[0].display_name;

      setLocalPlaceName(extractLocalPlace(displayName));

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,precipitation,weathercode&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,sunrise,sunset&timezone=auto`
      );
      if (!weatherRes.ok) {
        throw new Error(`Weather API error ${weatherRes.status}`);
      }
      const weatherData = await weatherRes.json();

      if (weatherData.current_weather) {
        setWeather({
          city: displayName,
          temperature: weatherData.current_weather.temperature,
          wind: weatherData.current_weather.windspeed,
          condition: weatherData.current_weather.weathercode,
        });
        setHourly(weatherData.hourly || null);
        setDaily(weatherData.daily || null);
        setSelectedDay(null);
        setSelectedHourIndex(null);
      } else {
        setError("Weather data not available.");
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  const formatHour = (dateTimeStr) => {
    const date = new Date(dateTimeStr);
    return date.getHours() + ":00";
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  };

  const getStartingHourlyIndex = () => {
    if (!hourly?.time) return 0;
    const now = new Date();
    for (let i = 0; i < hourly.time.length; i++) {
      const hourDate = new Date(hourly.time[i]);
      if (hourDate >= now) {
        return i;
      }
    }
    return 0;
  };

  const startHourlyIndex = React.useMemo(getStartingHourlyIndex, [hourly]);

  const filteredHourly = React.useMemo(() => {
    if (!hourly) return null;
    if (selectedDay) {
      const filteredIndices = hourly.time.reduce((arr, timeStr, idx) => {
        if (timeStr.startsWith(selectedDay)) arr.push(idx);
        return arr;
      }, []);
      return {
        time: filteredIndices.map(i => hourly.time[i]),
        temperature_2m: filteredIndices.map(i => hourly.temperature_2m[i]),
        precipitation: filteredIndices.map(i => hourly.precipitation[i]),
        weathercode: filteredIndices.map(i => hourly.weathercode[i]),
      };
    } else {
      return {
        time: hourly.time.slice(startHourlyIndex, startHourlyIndex + 24),
        temperature_2m: hourly.temperature_2m.slice(startHourlyIndex, startHourlyIndex + 24),
        precipitation: hourly.precipitation.slice(startHourlyIndex, startHourlyIndex + 24),
        weathercode: hourly.weathercode.slice(startHourlyIndex, startHourlyIndex + 24),
      };
    }
  }, [hourly, selectedDay, startHourlyIndex]);

  const bgClass = weather ? weatherBackgrounds[weather.condition] : "default-background";
  const isRainy = weather && ["rain-bg", "thunderstorm-bg"].includes(bgClass);

  return (
    <>
      <div className={`animated-bg ${bgClass}`}>
        {isRainy && <RainAnimation />}
      </div>
      <div className="container">

        <div className="app-logo-container">
          <img src={logo} alt="Weather Now logo" className="app-logo" />
        </div>

        <div className="search">
          <input
            value={city}
            onChange={e => setCity(e.target.value)}
            placeholder="Enter city"
            onKeyDown={e => { if (e.key === "Enter") fetchWeather(); }}
            aria-label="City"
          />
          <button onClick={fetchWeather} disabled={loading} aria-label="Search">
            {loading ? <LoadingSpinner /> : <SearchIcon />}
          </button>
        </div>

        <div className="location-display">
          {isDefaultLocation ? (
            <button className="map-link" onClick={() => {
              if (locationCoords) {
                const url = `https://www.google.com/maps/search/?api=1&query=${locationCoords.lat},${locationCoords.lon}`;
                window.open(url, "_blank");
              }
            }}>
              <span role="img" aria-label="location pin" className="location-icon">📍</span>
              <strong>{localPlaceName}</strong>
            </button>
          ) : (
            weather && <h2>{weather.city}</h2>
          )}
        </div>

        {weather && (
          <div className="current-weather card">
            <div className="weather-icon">{weatherIcons[weather.condition] || "🌥️"}</div>
            <div><strong>Temp:</strong> {weather.temperature} °C</div>
            <div><strong>Wind:</strong> {weather.wind} km/h</div>
            <div><strong>Condition:</strong> {getConditionText(weather.condition)}</div>
          </div>
        )}

        {filteredHourly && filteredHourly.time && filteredHourly.time.length > 0 && (
          <div className="hourly-forecast card">
            <h3>
              Hourly Forecast {selectedDay ? `for ${new Date(selectedDay).toDateString()}` : "(Next 24h)"}
              {selectedDay && <button className="clear-selection" onClick={() => setSelectedDay(null)}>Clear</button>}
            </h3>
            <div className="hourly-list">
              {filteredHourly.time.map((timeStr, idx) => (
                <div
                  key={timeStr}
                  className={`hourly-item ${selectedHourIndex === idx ? "selected-hour" : ""}`}
                  onClick={() => setSelectedHourIndex(idx)}
                  style={{ cursor: "pointer" }}
                >
                  <div>{formatHour(timeStr)}</div>
                  <div className="hourly-icon">{weatherIcons[filteredHourly.weathercode[idx]] || "🌥️"}</div>
                  <div>{filteredHourly.temperature_2m[idx]} °C</div>
                  <div>{filteredHourly.precipitation[idx] > 0 ? `${filteredHourly.precipitation[idx]} mm` : "-"}</div>
                  {selectedHourIndex === idx && (
                    <div className="hourly-detail">
                      Precipitation: {filteredHourly.precipitation[idx]} mm
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {daily && daily.time && (
          <div className="daily-forecast card">
            <h3>7-day Forecast</h3>
            <div className="daily-list">
              {daily.time.map((dateStr, idx) => (
                <div
                  key={dateStr}
                  className={`daily-item ${selectedDay === dateStr ? "selected-day" : ""}`}
                  onClick={() => {
                    setSelectedDay(dateStr);
                    setSelectedHourIndex(null);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <div>{formatDate(dateStr)}</div>
                  <div className="daily-icon">{weatherIcons[daily.weathercode[idx]] || "🌥️"}</div>
                  <div>Max: {daily.temperature_2m_max[idx]} °C</div>
                  <div>Min: {daily.temperature_2m_min[idx]} °C</div>
                  <div>Precip: {daily.precipitation_sum[idx]} mm</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sunrise / sunset arc moved to bottom */}
        {weather && daily && (
          <SunArc
            sunriseISO={daily.sunrise && daily.sunrise[0]}
            sunsetISO={daily.sunset && daily.sunset[0]}
          />
        )}
      </div>
    </>
  );
}

export default App;
