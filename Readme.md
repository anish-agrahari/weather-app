# Global Weather & Forecast Hub

A full-stack weather dashboard for viewing current conditions and a five-day forecast, saving weather summaries for date ranges, managing saved records, and exporting the database.

## Features

- Search for a location by place name or coordinates (`latitude,longitude`), or use the browser's current location.
- View current temperature, humidity, wind speed, and a five-day forecast.
- See a map for the resolved location and open related YouTube search results.
- Fetch historical or forecast daily temperatures for a selected date range. Saved records include the average daily maximum and minimum temperatures.
- Create, list, update, and delete saved weather records.
- Export saved records as CSV, JSON, or Markdown.

## Tech stack and data sources

- **Frontend:** React, Vite, Axios, and Lucide icons
- **Backend:** FastAPI, Pydantic, SQLAlchemy, and SQLite
- **Weather and geocoding:** [Open-Meteo](https://open-meteo.com/) APIs
- **Map:** [OpenStreetMap](https://www.openstreetmap.org/)

The app calls Open-Meteo from the backend and does not require an API key. An internet connection is needed for geocoding and weather requests. Historical versus forecast data is selected by the backend based on the requested date range; available dates depend on Open-Meteo's API limits.

## Requirements

- Python 3.10 or later
- Node.js and npm
- Internet access for external weather and geocoding data

## Run locally

Start the backend and frontend in separate terminals.

### 1. Start the backend

In PowerShell:

```powershell
cd C:\hpr\weather-app\backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API is available at <http://127.0.0.1:8000>. Interactive API documentation is at <http://127.0.0.1:8000/docs>.

The backend uses SQLite at `backend/weather.db` when started from the `backend` directory. The database and its tables are created automatically if needed.

### 2. Start the frontend

In another PowerShell terminal:

```powershell
cd C:\hpr\weather-app\frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally <http://localhost:5173>). The frontend currently sends API requests to `http://127.0.0.1:8000/api`, so run the backend at that address and port.

## API overview

All application routes are prefixed with `/api`.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/live-weather?location={location}` | Resolve a location and return current conditions plus a five-day forecast |
| `POST` | `/records` | Fetch weather for a date range and save a record |
| `GET` | `/records` | List saved records, newest first |
| `PUT` | `/records/{record_id}` | Update a saved record and refresh its weather data |
| `DELETE` | `/records/{record_id}` | Delete a saved record |
| `GET` | `/export/{fmt}` | Download records as `csv`, `json`, or `md` |

Create a record with JSON such as:

```json
{
  "location": "Mumbai",
  "start_date": "2026-11-20",
  "end_date": "2026-11-25"
}
```

Dates use the `YYYY-MM-DD` format, and the end date must not precede the start date. The weather service must have data available for the requested range.

## Frontend scripts

Run these commands from `frontend/`:

```powershell
npm run dev      # Start the Vite development server
npm run build    # Create a production build in frontend/dist/
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
```
