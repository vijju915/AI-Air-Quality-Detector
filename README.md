# AirSense — Full-stack AI Air Quality Detector

A full-stack upgrade of the original HTML/CSS/JavaScript project.

Founder-Vijay

## Features
- City search and browser geolocation
- Current US AQI, PM2.5, PM10, CO, NO2, ozone, temperature and humidity
- Recent hourly AQI + available forecast chart
- Pollutant chart
- Leaflet / OpenStreetMap location map
- Compare up to four searched cities
- Experimental JavaScript linear-regression trend estimate
- Browser pollution threshold notifications
- Dark mode
- PDF report export
- Express API server and saved lookup history
- MongoDB persistence when `MONGODB_URI` is configured; temporary in-memory history otherwise

## Requirements
- Node.js 18 or later (Node 18+ provides built-in `fetch`)
- npm
- Optional: MongoDB local installation or MongoDB Atlas connection string

## Run locally
1. Extract the ZIP and open this folder in VS Code.
2. Open the VS Code terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Optional MongoDB setup:
   - Copy `.env.example` to `.env`.
   - Keep the local MongoDB URI, or replace it with your MongoDB Atlas connection string.
   - If you skip this step, the app still runs but lookup history is lost when the server restarts.

5. Start the server:

   ```bash
   npm start
   ```

6. Open **http://localhost:5000** in your browser.

## Important notes
- Do not open `public/index.html` directly. Run the Express server and use the localhost URL.
- Chart.js, Leaflet, OpenStreetMap tiles, jsPDF and Google Fonts are loaded from CDNs, so an internet connection is required.
- The app calls Open-Meteo from the backend. Review Open-Meteo's current API terms and attribution requirements before public deployment.
- The trend insight is a simple regression over recent AQI observations. It is an experimental estimate, not a trained or validated machine-learning model and not a health diagnosis.
- AQI and pollutant data can be delayed or unavailable in some locations. Follow local government advisories for health decisions.
- Browser notifications require permission and generally work on localhost or HTTPS.
- This starter has no authentication. Add authentication, rate limiting, input validation, and deployment secrets before making it a public multi-user service.

## Project structure
```text
air-quality-fullstack/
├── server.js
├── package.json
├── .env.example
├── README.md
└── public/
    ├── index.html
    ├── airquality.css
    └── airquality.js
```

## API endpoints
- `GET /api/health` — server and database status
- `GET /api/geocode?city=Pune` — city search
- `GET /api/air-quality?latitude=18.52&longitude=73.85` — current, hourly, past and forecast AQI data
- `GET /api/weather?latitude=18.52&longitude=73.85` — current weather
- `POST /api/history` — save one lookup
- `GET /api/history?city=Pune` — read saved lookups
