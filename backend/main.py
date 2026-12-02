from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from sqlalchemy import create_engine, Column, Integer, String, Float, Date, Text
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import date, datetime
import requests
import csv
import io
import json

# 1. Database Setup (SQLite)
DATABASE_URL = "sqlite:///./weather.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class WeatherRecord(Base):
    __tablename__ = "weather_records"
    id = Column(Integer, primary_key=True, index=True)
    location_input = Column(String, nullable=False)
    resolved_name = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    avg_temp_max = Column(Float)
    avg_temp_min = Column(Float)
    daily_summary = Column(Text)  # JSON string of daily temps

Base.metadata.create_all(bind=engine)

# 2. FastAPI App & CORS
app = FastAPI(title="PM Accelerator Weather API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 3. Pydantic Validation Models
class WeatherCreateRequest(BaseModel):
    location: str
    start_date: date
    end_date: date

    @field_validator("end_date")
    @classmethod
    def check_dates(cls, v, info):
        if "start_date" in info.data and v < info.data["start_date"]:
            raise ValueError("end_date cannot be earlier than start_date")
        return v

class WeatherUpdateRequest(BaseModel):
    location: str | None = None
    start_date: date | None = None
    end_date: date | None = None

# 4. Helper: Geocode Location (Supports "lat,lon" GPS or City/Zip/Landmark)
def resolve_location(loc_str: str):
    loc_str = loc_str.strip()
    if "," in loc_str:
        parts = loc_str.split(",")
        if len(parts) == 2:
            try:
                lat, lon = float(parts[0].strip()), float(parts[1].strip())
                if -90 <= lat <= 90 and -180 <= lon <= 180:
                    return {"name": f"GPS ({lat:.2f}, {lon:.2f})", "lat": lat, "lon": lon}
            except ValueError:
                pass

    geo_url = "https://geocoding-api.open-meteo.com/v1/search"
    res = requests.get(geo_url, params={"name": loc_str, "count": 1, "language": "en", "format": "json"}, timeout=10)
    data = res.json()
    if not data.get("results"):
        raise HTTPException(status_code=404, detail=f"Location '{loc_str}' not found. Try a valid city, zip code, or 'lat,lon'.")
    
    top = data["results"][0]
    full_name = f"{top['name']}, {top.get('admin1', '')} ({top.get('country', '')})".replace(",  (", " (")
    return {"name": full_name, "lat": top["latitude"], "lon": top["longitude"]}

# 5. Helper: Fetch Historical/Forecast Range Temperatures
def fetch_range_weather(lat: float, lon: float, start_d: date, end_d: date):
    today = date.today()
    # Use archive API for past dates, forecast API if dates are recent/upcoming
    if end_d < today:
        url = "https://archive-api.open-meteo.com/v1/archive"
    else:
        url = "https://api.open-meteo.com/v1/forecast"

    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": start_d.isoformat(),
        "end_date": end_d.isoformat(),
        "daily": "temperature_2m_max,temperature_2m_min",
        "timezone": "auto"
    }
    res = requests.get(url, params=params, timeout=10)
    if res.status_code != 200:
        raise HTTPException(status_code=400, detail="Weather API failed for the requested date range. Keep dates within valid historical/forecast bounds.")
    
    daily = res.json().get("daily", {})
    times = daily.get("time", [])
    t_max = [x for x in daily.get("temperature_2m_max", []) if x is not None]
    t_min = [x for x in daily.get("temperature_2m_min", []) if x is not None]

    if not t_max:
        raise HTTPException(status_code=404, detail="No temperature data available for these dates.")

    summary = [
        {"date": d, "max": mx, "min": mn}
        for d, mx, mn in zip(times, daily.get("temperature_2m_max", []), daily.get("temperature_2m_min", []))
    ]
    return round(sum(t_max) / len(t_max), 1), round(sum(t_min) / len(t_min), 1), json.dumps(summary)

# --- ENDPOINTS ---

@app.get("/api/live-weather")
def get_live_weather(location: str):
    """Fetches current weather + 5-day forecast for Frontend Assessment #1"""
    geo = resolve_location(location)
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": geo["lat"],
        "longitude": geo["lon"],
        "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
        "forecast_days": 5,
        "timezone": "auto"
    }
    res = requests.get(url, params=params, timeout=10)
    if res.status_code != 200:
        raise HTTPException(status_code=502, detail="Failed to fetch live weather from external API.")
    return {"location": geo, "weather": res.json()}

# CREATE
@app.post("/api/records")
def create_record(payload: WeatherCreateRequest):
    geo = resolve_location(payload.location)
    avg_max, avg_min, summary_json = fetch_range_weather(geo["lat"], geo["lon"], payload.start_date, payload.end_date)
    
    db = SessionLocal()
    record = WeatherRecord(
        location_input=payload.location,
        resolved_name=geo["name"],
        latitude=geo["lat"],
        longitude=geo["lon"],
        start_date=payload.start_date,
        end_date=payload.end_date,
        avg_temp_max=avg_max,
        avg_temp_min=avg_min,
        daily_summary=summary_json
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    db.close()
    return record

# READ
@app.get("/api/records")
def read_records():
    db = SessionLocal()
    records = db.query(WeatherRecord).order_by(WeatherRecord.id.desc()).all()
    db.close()
    return records

# UPDATE
@app.put("/api/records/{record_id}")
def update_record(record_id: int, payload: WeatherUpdateRequest):
    db = SessionLocal()
    record = db.query(WeatherRecord).filter(WeatherRecord.id == record_id).first()
    if not record:
        db.close()
        raise HTTPException(status_code=404, detail="Record not found")

    new_loc = payload.location if payload.location else record.location_input
    new_start = payload.start_date if payload.start_date else record.start_date
    new_end = payload.end_date if payload.end_date else record.end_date

    if new_end < new_start:
        db.close()
        raise HTTPException(status_code=400, detail="end_date cannot be earlier than start_date")

    geo = resolve_location(new_loc)
    avg_max, avg_min, summary_json = fetch_range_weather(geo["lat"], geo["lon"], new_start, new_end)

    record.location_input = new_loc
    record.resolved_name = geo["name"]
    record.latitude = geo["lat"]
    record.longitude = geo["lon"]
    record.start_date = new_start
    record.end_date = new_end
    record.avg_temp_max = avg_max
    record.avg_temp_min = avg_min
    record.daily_summary = summary_json

    db.commit()
    db.refresh(record)
    db.close()
    return record

# DELETE
@app.delete("/api/records/{record_id}")
def delete_record(record_id: int):
    db = SessionLocal()
    record = db.query(WeatherRecord).filter(WeatherRecord.id == record_id).first()
    if not record:
        db.close()
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    db.close()
    return {"message": f"Record {record_id} deleted successfully"}

# EXPORT (CSV, JSON, Markdown)
@app.get("/api/export/{fmt}")
def export_data(fmt: str):
    db = SessionLocal()
    records = db.query(WeatherRecord).all()
    db.close()

    fmt = fmt.lower()
    if fmt == "json":
        data = [
            {
                "id": r.id, "location": r.resolved_name,
                "start_date": str(r.start_date), "end_date": str(r.end_date),
                "avg_temp_max_c": r.avg_temp_max, "avg_temp_min_c": r.avg_temp_min
            }
            for r in records
        ]
        return Response(
            content=json.dumps(data, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": "attachment; filename=weather_export.json"}
        )
    elif fmt == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["ID", "Location", "Start Date", "End Date", "Avg Max Temp (C)", "Avg Min Temp (C)"])
        for r in records:
            writer.writerow([r.id, r.resolved_name, r.start_date, r.end_date, r.avg_temp_max, r.avg_temp_min])
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=weather_export.csv"}
        )
    elif fmt == "md":
        lines = [
            "# Exported Weather Database Records\n",
            "| ID | Location | Start Date | End Date | Avg Max (°C) | Avg Min (°C) |",
            "|---|---|---|---|---|---|"
        ]
        for r in records:
            lines.append(f"| {r.id} | {r.resolved_name} | {r.start_date} | {r.end_date} | {r.avg_temp_max} | {r.avg_temp_min} |")
        return Response(
            content="\n".join(lines),
            media_type="text/markdown",
            headers={"Content-Disposition": "attachment; filename=weather_export.md"}
        )
    else:
        raise HTTPException(status_code=400, detail="Supported formats: json, csv, md")