import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Search,
  MyLocation,
  WaterDrop,
  Air,
  Thermostat,
  Visibility,
  Umbrella,
  LocationOn,
} from "@mui/icons-material";
import { ClipLoader } from "react-spinners";
import { fetchApi } from "./features/fetchDataSlice";
import "./index.css";

const QUICK_CITIES = [
  { label: "Jakarta", query: "Jakarta" },
  { label: "Bandung", query: "Bandung" },
  { label: "Surabaya", query: "Surabaya" },
  { label: "Yogyakarta", query: "Yogyakarta" },
  { label: "Bali", query: "Denpasar" },
  { label: "Tokyo", query: "Tokyo" },
  { label: "London", query: "London" },
];

const COPY = {
  id: {
    subtitle: "Prakiraan Cuaca Real-Time",
    placeholder: "Cari nama kota...",
    search: "Cari",
    myLocation: "Gunakan lokasi saya",
    notFound: "Kota tidak ditemukan. Coba ejaan lain seperti Jakarta, Surabaya, atau Tokyo.",
    networkError: "Gagal mengambil data cuaca. Periksa koneksi internet lalu coba lagi.",
    geoUnsupported: "Browser tidak mendukung deteksi lokasi otomatis.",
    geoDenied: "Izin lokasi ditolak. Anda tetap bisa mencari kota secara manual.",
    feelsLike: "Terasa Seperti",
    humidity: "Kelembapan",
    wind: "Angin",
    visibility: "Jarak Pandang",
    min: "Min",
    max: "Maks",
    hourlyTitle: "Prakiraan Per 3 Jam",
    dailyTitle: "Prakiraan 5 Hari",
    today: "Hari ini",
    kmh: "km/j",
    popularCities: "Kota populer",
    backToJakarta: "Kembali ke Jakarta",
  },
  en: {
    subtitle: "Real-Time Weather Forecast",
    placeholder: "Search city...",
    search: "Search",
    myLocation: "Use my location",
    notFound: "City not found. Try another spelling like Jakarta, Bali, or Tokyo.",
    networkError: "Unable to load weather data. Please check your connection and try again.",
    geoUnsupported: "Geolocation is not supported by your browser.",
    geoDenied: "Location access was denied. You can still search for a city manually.",
    feelsLike: "Feels Like",
    humidity: "Humidity",
    wind: "Wind",
    visibility: "Visibility",
    min: "Min",
    max: "Max",
    hourlyTitle: "Next 3-Hour Intervals",
    dailyTitle: "5-Day Forecast",
    today: "Today",
    kmh: "km/h",
    popularCities: "Popular cities",
    backToJakarta: "Back to Jakarta",
  },
};

function formatTemp(celsius, unit) {
  if (typeof celsius !== "number" || Number.isNaN(celsius)) return "--";
  const val = unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(val)}°${unit}`;
}

function capitalize(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getSkyMood(data) {
  const icon = data?.weather?.[0]?.icon || "";
  const main = (data?.weather?.[0]?.main || "").toLowerCase();
  const isNight = icon.endsWith("n");
  if (main.includes("rain") || main.includes("drizzle") || main.includes("thunder")) {
    return isNight ? "sky-storm-night" : "sky-rain";
  }
  if (isNight) return "sky-night";
  if (main.includes("cloud") || main.includes("mist") || main.includes("haze")) {
    return "sky-cloudy";
  }
  return "sky-day";
}

function formatDayLabel(dateStr, index, lang, todayLabel) {
  if (index === 0) return todayLabel;
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatHourLabel(dtTxt) {
  if (!dtTxt || dtTxt.length < 16) return "";
  return dtTxt.slice(11, 16);
}

const App = () => {
  const { loading, data, hourly, daily, error } = useSelector((state) => state.weatherApi);
  const dispatch = useDispatch();

  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem("weather_lang_v2") || "id";
    } catch {
      return "id";
    }
  });
  const [unit, setUnit] = useState("C");
  const [queryTarget, setQueryTarget] = useState(() => {
    try {
      const saved = localStorage.getItem("weather_city_v2");
      return { city: saved || "Jakarta", coords: null };
    } catch {
      return { city: "Jakarta", coords: null };
    }
  });
  const [inputValue, setInputValue] = useState("");
  const [geoNotice, setGeoNotice] = useState("");
  const [locating, setLocating] = useState(false);

  const t = COPY[language] || COPY.id;

  useEffect(() => {
    dispatch(fetchApi({ city: queryTarget.city, coords: queryTarget.coords, lang: language }));
  }, [queryTarget, language, dispatch]);

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned) return;
    setGeoNotice("");
    setQueryTarget({ city: cleaned, coords: null });
    setInputValue("");
  };

  const handleQuickCity = (cityQuery) => {
    setGeoNotice("");
    setQueryTarget({ city: cityQuery, coords: null });
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setGeoNotice(t.geoUnsupported);
      return;
    }
    setLocating(true);
    setGeoNotice("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setQueryTarget({
          city: "",
          coords: { lat: pos.coords.latitude, lon: pos.coords.longitude },
        });
      },
      () => {
        setLocating(false);
        setGeoNotice(t.geoDenied);
      },
      { timeout: 8000 }
    );
  };

  const todayFormatted = new Date().toLocaleDateString(language === "id" ? "id-ID" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const cityName = data?.name || "";
  const country = data?.sys?.country || "";
  const temp = data?.main?.temp;
  const feelsLike = data?.main?.feels_like;
  const tempMin = data?.main?.temp_min;
  const tempMax = data?.main?.temp_max;
  const humidity = data?.main?.humidity;
  const windKmh = typeof data?.wind?.speed === "number" ? Math.round(data.wind.speed * 3.6) : null;
  const visibilityKm =
    typeof data?.visibility === "number" ? (data.visibility / 1000).toFixed(1) : null;
  const icon = data?.weather?.[0]?.icon || "02d";
  const description = capitalize(data?.weather?.[0]?.description || "");
  const skyMood = getSkyMood(data);

  return (
    <div className={`sky-background ${skyMood}`}>
      {/* Background atmospheric layer (strictly behind card, never blocks clicks or text) */}
      <div className="sky-scene" aria-hidden="true">
        <div className="sun" />
        <div className="moon" />
        <div className="stars" />
        <div className="stars2" />
        <div className="shooting-star" />
        <div className="balloon">
          <div className="balloon-body" />
          <div className="balloon-basket" />
        </div>
        <div className="cloud cloud-1" />
        <div className="cloud cloud-2" />
        <div className="cloud cloud-3" />
        <div className="cloud cloud-4" />
        <div className="mountain mountain-1" />
        <div className="mountain mountain-2" />
        <div className="mountain mountain-3" />
      </div>

      <main className="weather-shell">
        <section className="weather-card" aria-label="Aplikasi Prakiraan Cuaca">
          {/* Top Bar */}
          <header className="weather-header">
            <div className="weather-brand">
              <span className="weather-brand-dot" aria-hidden="true" />
              <div>
                <h1 className="weather-brand-title">CuacaKu</h1>
                <p className="weather-brand-sub">{t.subtitle}</p>
              </div>
            </div>

            <div className="weather-controls">
              <div className="segmented-toggle" role="group" aria-label="Satuan suhu">
                <button
                  type="button"
                  className={unit === "C" ? "is-active" : ""}
                  onClick={() => setUnit("C")}
                >
                  °C
                </button>
                <button
                  type="button"
                  className={unit === "F" ? "is-active" : ""}
                  onClick={() => setUnit("F")}
                >
                  °F
                </button>
              </div>
              <button
                type="button"
                className="lang-toggle"
                onClick={() => setLanguage(language === "id" ? "en" : "id")}
                aria-label="Ganti bahasa"
              >
                {language === "id" ? "EN" : "ID"}
              </button>
            </div>
          </header>

          {/* Search Bar */}
          <form className="search-row" onSubmit={handleSearch}>
            <div className="search-input-wrap">
              <Search className="search-icon" fontSize="small" />
              <input
                type="text"
                className="search-input"
                placeholder={t.placeholder}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                aria-label={t.placeholder}
              />
            </div>
            <button type="submit" className="search-btn">
              {t.search}
            </button>
            <button
              type="button"
              className="geo-btn"
              onClick={handleGeolocate}
              disabled={locating}
              title={t.myLocation}
              aria-label={t.myLocation}
            >
              <MyLocation fontSize="small" />
            </button>
          </form>

          {/* Quick City Chips */}
          <div className="quick-cities" role="navigation" aria-label={t.popularCities}>
            {QUICK_CITIES.map((item) => {
              const isSelected =
                cityName.toLowerCase() === item.query.toLowerCase() ||
                cityName.toLowerCase() === item.label.toLowerCase();
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`city-chip ${isSelected ? "is-active" : ""}`}
                  onClick={() => handleQuickCity(item.query)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {geoNotice && (
            <div className="notice-banner" role="status">
              {geoNotice}
            </div>
          )}

          {/* Weather Content */}
          {loading ? (
            <div className="status-panel">
              <ClipLoader color="#38bdf8" size={44} />
            </div>
          ) : error ? (
            <div className="status-panel is-error" role="alert">
              <p>{error === "NOT_FOUND" ? t.notFound : t.networkError}</p>
              <button
                type="button"
                className="search-btn"
                onClick={() => handleQuickCity("Jakarta")}
              >
                {t.backToJakarta}
              </button>
            </div>
          ) : data ? (
            <div className="weather-body">
              {/* Hero Current Weather */}
              <div className="hero-weather">
                <div className="hero-left">
                  <div className="location-row">
                    <LocationOn fontSize="small" className="location-pin" />
                    <h2 className="city-name">
                      {cityName}
                      {country ? <span className="country-code">{country}</span> : null}
                    </h2>
                  </div>
                  <p className="date-label">{todayFormatted}</p>

                  <div className="temp-row">
                    <span className="temp-value">{formatTemp(temp, unit)}</span>
                    <div className="condition-stack">
                      <span className="condition-desc">{description}</span>
                      <span className="minmax-label">
                        {t.min} {formatTemp(tempMin, unit)} · {t.max} {formatTemp(tempMax, unit)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="hero-icon-wrap">
                  <img
                    src={`https://openweathermap.org/img/wn/${icon}@2x.png`}
                    alt={description || "Ikon cuaca"}
                    className="hero-weather-icon"
                    width={96}
                    height={96}
                  />
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="metrics-grid">
                <div className="metric-tile">
                  <div className="metric-head">
                    <Thermostat fontSize="small" />
                    <span>{t.feelsLike}</span>
                  </div>
                  <strong className="metric-val">{formatTemp(feelsLike, unit)}</strong>
                </div>

                <div className="metric-tile">
                  <div className="metric-head">
                    <WaterDrop fontSize="small" />
                    <span>{t.humidity}</span>
                  </div>
                  <strong className="metric-val">
                    {typeof humidity === "number" ? `${humidity}%` : "--"}
                  </strong>
                </div>

                <div className="metric-tile">
                  <div className="metric-head">
                    <Air fontSize="small" />
                    <span>{t.wind}</span>
                  </div>
                  <strong className="metric-val">
                    {windKmh !== null ? `${windKmh} ${t.kmh}` : "--"}
                  </strong>
                </div>

                <div className="metric-tile">
                  <div className="metric-head">
                    <Visibility fontSize="small" />
                    <span>{t.visibility}</span>
                  </div>
                  <strong className="metric-val">
                    {visibilityKm !== null ? `${visibilityKm} km` : "--"}
                  </strong>
                </div>
              </div>

              {/* Hourly Forecast */}
              {hourly.length > 0 && (
                <div className="forecast-section">
                  <h3 className="section-heading">{t.hourlyTitle}</h3>
                  <div className="hourly-strip">
                    {hourly.map((slot) => (
                      <div key={slot.dt} className="hourly-item">
                        <span className="hourly-time">{formatHourLabel(slot.dt_txt)}</span>
                        <img
                          src={`https://openweathermap.org/img/wn/${slot.weather?.[0]?.icon || "02d"}.png`}
                          alt={slot.weather?.[0]?.description || ""}
                          width={40}
                          height={40}
                          loading="lazy"
                        />
                        <strong className="hourly-temp">{formatTemp(slot.main?.temp, unit)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5-Day Forecast */}
              {daily.length > 0 && (
                <div className="forecast-section">
                  <h3 className="section-heading">{t.dailyTitle}</h3>
                  <div className="daily-list">
                    {daily.map((dayItem, idx) => (
                      <div key={dayItem.date} className="daily-row">
                        <span className="daily-day">
                          {formatDayLabel(dayItem.date, idx, language, t.today)}
                        </span>
                        <div className="daily-mid">
                          <img
                            src={`https://openweathermap.org/img/wn/${dayItem.icon}.png`}
                            alt={dayItem.description}
                            width={34}
                            height={34}
                            loading="lazy"
                          />
                          <span className="daily-desc">{capitalize(dayItem.description)}</span>
                        </div>
                        <div className="daily-right">
                          {dayItem.pop > 0 && (
                            <span className="daily-pop" title="Peluang hujan">
                              <Umbrella sx={{ fontSize: 13 }} /> {dayItem.pop}%
                            </span>
                          )}
                          <span className="daily-temps">
                            <strong>{formatTemp(dayItem.max, unit)}</strong>
                            <span className="daily-min">{formatTemp(dayItem.min, unit)}</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>

        <footer className="weather-footer">
          <span>© 2026 Ilham Saputra</span>
          <span>Data: OpenWeatherMap</span>
        </footer>
      </main>
    </div>
  );
};

export default App;
