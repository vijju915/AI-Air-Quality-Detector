require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const historySchema = new mongoose.Schema({
  city: { type: String, required: true },
  latitude: Number,
  longitude: Number,
  aqi: Number,
  category: String,
  pm25: Number,
  pm10: Number,
  recordedAt: { type: Date, default: Date.now }
});
const History = mongoose.model("History", historySchema);
let memoryHistory = [];

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`External API returned ${response.status}`);
  return response.json();
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "memory mode" });
});

app.get("/api/geocode", async (req, res) => {
  try {
    const name = String(req.query.city || "").trim();
    if (!name) return res.status(400).json({ error: "City is required." });
    const data = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`);
    res.json(data.results || []);
  } catch (error) {
    res.status(502).json({ error: "Could not find the city right now." });
  }
});

app.get("/api/air-quality", async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ error: "Valid latitude and longitude are required." });
    }
    const url = new URL("https://air-quality-api.open-meteo.com/v1/air-quality");
    url.search = new URLSearchParams({
      latitude, longitude,
      current: "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone,us_aqi",
      hourly: "us_aqi,pm2_5,pm10",
      past_days: "2",
      forecast_days: "3",
      timezone: "auto"
    }).toString();
    const data = await getJson(url);
    res.json(data);
  } catch (error) {
    res.status(502).json({ error: "Could not load air-quality data." });
  }
});

app.get("/api/weather", async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ error: "Valid coordinates are required." });
    }
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude, longitude,
      current: "temperature_2m,relative_humidity_2m",
      timezone: "auto"
    }).toString();
    res.json(await getJson(url));
  } catch {
    res.status(502).json({ error: "Could not load weather data." });
  }
});

app.post("/api/history", async (req, res) => {
  try {
    const { city, latitude, longitude, aqi, category, pm25, pm10 } = req.body;
    if (!city || !Number.isFinite(Number(aqi))) return res.status(400).json({ error: "City and valid AQI are required." });
    const item = { city, latitude, longitude, aqi: Number(aqi), category, pm25, pm10, recordedAt: new Date() };
    if (mongoose.connection.readyState === 1) {
      const saved = await History.create(item);
      return res.status(201).json(saved);
    }
    memoryHistory.unshift(item);
    memoryHistory = memoryHistory.slice(0, 200);
    res.status(201).json(item);
  } catch {
    res.status(500).json({ error: "Could not save history." });
  }
});

app.get("/api/history", async (req, res) => {
  try {
    const city = String(req.query.city || "").trim();
    const rows = mongoose.connection.readyState === 1
      ? await History.find(city ? { city: new RegExp(`^${city}$`, "i") } : {}).sort({ recordedAt: -1 }).limit(100).lean()
      : memoryHistory.filter(x => !city || x.city.toLowerCase() === city.toLowerCase()).slice(0, 100);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Could not load saved history." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

async function start() {
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log("MongoDB connected.");
    } catch (error) {
      console.warn("MongoDB connection failed; using temporary in-memory history.", error.message);
    }
  } else {
    console.log("MONGODB_URI not set; history will be temporary until server restarts.");
  }
  app.listen(PORT, () => console.log(`Air Quality app running at http://localhost:${PORT}`));
}
start();
