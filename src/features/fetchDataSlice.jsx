import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

const API_KEY = "72b809e0a5c9a17ce77e727b3951d8b2";
const BASE_URL = "https://api.openweathermap.org/data/2.5";

const CITY_ALIASES = {
  kairo: "Cairo",
  mesir: "Cairo",
  singapura: "Singapore",
  jogja: "Yogyakarta",
  yogya: "Yogyakarta",
  bali: "Denpasar",
  mekkah: "Mecca",
  mekah: "Mecca",
  madinah: "Medina",
  inggris: "London",
  jepang: "Tokyo",
  korea: "Seoul",
  belanda: "Amsterdam",
  prancis: "Paris",
  perancis: "Paris",
  jerman: "Berlin",
  italia: "Rome",
  roma: "Rome",
  spanyol: "Madrid",
  rusia: "Moscow",
  moskow: "Moscow",
  turki: "Istanbul",
  amerika: "New York",
  tiongkok: "Beijing",
  cina: "Beijing",
  malaysia: "Kuala Lumpur",
};

function normalizeCityQuery(rawCity) {
  const cleaned = String(rawCity || "").trim();
  const key = cleaned.toLowerCase();
  return CITY_ALIASES[key] || cleaned;
}

function buildDailyForecast(list = []) {
  const byDay = new Map();
  for (const item of list) {
    const dayKey = (item.dt_txt || "").slice(0, 10);
    if (!dayKey) continue;
    const prev = byDay.get(dayKey);
    const minT = item.main?.temp_min ?? item.main?.temp ?? 0;
    const maxT = item.main?.temp_max ?? item.main?.temp ?? 0;
    const pop = Math.round((item.pop || 0) * 100);
    const hour = Number((item.dt_txt || "").slice(11, 13));

    if (!prev) {
      byDay.set(dayKey, {
        date: dayKey,
        dt: item.dt,
        min: minT,
        max: maxT,
        pop,
        icon: item.weather?.[0]?.icon || "01d",
        description: item.weather?.[0]?.description || "",
        bestHourDist: Math.abs(hour - 12),
      });
    } else {
      prev.min = Math.min(prev.min, minT);
      prev.max = Math.max(prev.max, maxT);
      prev.pop = Math.max(prev.pop, pop);
      const dist = Math.abs(hour - 12);
      if (dist < prev.bestHourDist) {
        prev.bestHourDist = dist;
        prev.icon = item.weather?.[0]?.icon || prev.icon;
        prev.description = item.weather?.[0]?.description || prev.description;
      }
    }
  }
  return Array.from(byDay.values()).slice(0, 5);
}

export const fetchApi = createAsyncThunk(
  "weatherApi/fetchData",
  async ({ city, coords, lang }, { rejectWithValue }) => {
    try {
      const params = coords
        ? `lat=${coords.lat}&lon=${coords.lon}`
        : `q=${encodeURIComponent(normalizeCityQuery(city))}`;

      const [currentRes, forecastRes] = await Promise.all([
        axios.get(`${BASE_URL}/weather?${params}&appid=${API_KEY}&units=metric&lang=${lang}`),
        axios
          .get(`${BASE_URL}/forecast?${params}&appid=${API_KEY}&units=metric&lang=${lang}`)
          .catch(() => ({ data: { list: [] } })),
      ]);

      const currentData = currentRes.data;
      const forecastList = forecastRes.data?.list || [];

      if (currentData?.name) {
        try {
          localStorage.setItem("weather_city_v2", currentData.name);
          localStorage.setItem("weather_lang_v2", lang);
        } catch {
          // Ignore storage error
        }
      }

      return {
        current: currentData,
        hourly: forecastList.slice(0, 6),
        daily: buildDailyForecast(forecastList),
      };
    } catch (err) {
      const status = err?.response?.status;
      return rejectWithValue(status === 404 ? "NOT_FOUND" : "NETWORK_ERROR");
    }
  }
);

const FetchDataSlice = createSlice({
  name: "weatherApi",
  initialState: {
    loading: false,
    data: null,
    hourly: [],
    daily: [],
    error: null,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchApi.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchApi.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload.current;
        state.hourly = action.payload.hourly;
        state.daily = action.payload.daily;
        state.error = null;
      })
      .addCase(fetchApi.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "NETWORK_ERROR";
      });
  },
});

export default FetchDataSlice.reducer;
