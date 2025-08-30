import React from "react";

function getConditionText(code) {
  // Open-Meteo basic code map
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

const WeatherCard = ({ city, temperature, wind, condition }) => (
  <div className="card">
    <h2>{city}</h2>
    <div className="weather-info">
      <span><strong>Temperature:</strong> {temperature} °C</span>
      <span><strong>Wind Speed:</strong> {wind} km/h</span>
      <span><strong>Condition:</strong> {getConditionText(condition)}</span>
    </div>
  </div>
);

export default WeatherCard;
