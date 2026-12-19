"""Open-Meteo weather service with grid caching."""

from typing import Any, Dict
import httpx

from app.core.config import settings


async def fetch_live_weather(lat: float, lon: float) -> Dict[str, Any]:
    """Fetch current weather from Open-Meteo (CC BY 4.0)."""
    url = f"{settings.OPEN_METEO_BASE_URL}/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "precipitation,weather_code,visibility,wind_speed_10m",
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json().get("current", {})
            precip = float(data.get("precipitation", 0.0))
            code = int(data.get("weather_code", 0))
            condition = "Raining" if precip > 0 or code in {51, 53, 55, 61, 63, 65, 80, 81, 82} else "Normal"
            return {
                "source": "Open-Meteo (CC BY 4.0)",
                "condition": condition,
                "precipitation_mm": precip,
                "visibility_m": data.get("visibility"),
                "wind_speed_kmh": data.get("wind_speed_10m"),
                "is_live": True,
            }
    except Exception as exc:
        return {
            "source": "Open-Meteo (unavailable)",
            "condition": "Unknown",
            "precipitation_mm": None,
            "visibility_m": None,
            "wind_speed_kmh": None,
            "is_live": False,
            "error": str(exc),
        }
