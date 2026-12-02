"""Demonstration data seeding and cleanup script.

Every seeded reading is explicitly marked with:
    is_demo = True
    data_source = "SIMULATED_DEMO_DATASET"

Usage:
    python -m app.scripts.seed_demo_data
    python -m app.scripts.seed_demo_data --clear-demo
"""

import argparse
from datetime import datetime, timedelta, timezone
import math
from typing import List, Tuple
from sqlalchemy import delete, select

from app.database import Base, SessionLocal, engine
from app.models.air_quality import AirQualityReading
from app.models.location import MonitoringLocation


DEMO_SOURCE_TAG = "SIMULATED_DEMO_DATASET"

DEMO_LOCATIONS_SPEC = [
    {
        "location_name": "Roadside Corridor A (Demo)",
        "city": "New Delhi",
        "state": "Delhi",
        "country": "India",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "description": "Simulated high-traffic arterial roadside profile (DEMONSTRATION DATA ONLY).",
        "base_pm25": 88.0,
        "base_pm10": 152.0,
        "spike_day": 6,
    },
    {
        "location_name": "Transit Junction B (Demo)",
        "city": "Bengaluru",
        "state": "Karnataka",
        "country": "India",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "description": "Simulated mixed commercial commuter hub profile (DEMONSTRATION DATA ONLY).",
        "base_pm25": 68.0,
        "base_pm10": 122.0,
        "spike_day": None,
    },
    {
        "location_name": "Industrial Edge C (Demo)",
        "city": "Pune",
        "state": "Maharashtra",
        "country": "India",
        "latitude": 18.5204,
        "longitude": 73.8567,
        "description": "Simulated logistics and coarse-dust corridor profile (DEMONSTRATION DATA ONLY).",
        "base_pm25": 82.0,
        "base_pm10": 174.0,
        "spike_day": 5,
    },
    {
        "location_name": "Residential Buffer D (Demo)",
        "city": "Chandigarh",
        "state": "Chandigarh",
        "country": "India",
        "latitude": 30.7333,
        "longitude": 76.7794,
        "description": "Simulated low-density residential baseline profile (DEMONSTRATION DATA ONLY).",
        "base_pm25": 41.0,
        "base_pm10": 74.0,
        "spike_day": None,
    },
]


def clear_demo_data() -> Tuple[int, int]:
    """Remove all demonstration readings and demo-tagged locations."""
    db = SessionLocal()
    try:
        res_readings = db.execute(
            delete(AirQualityReading).where(AirQualityReading.is_demo.is_(True))
        )
        removed_readings = res_readings.rowcount or 0

        # Remove demo locations that no longer have any readings attached
        demo_names = [loc["location_name"] for loc in DEMO_LOCATIONS_SPEC]
        removed_locations = 0
        for loc in db.scalars(
            select(MonitoringLocation).where(MonitoringLocation.location_name.in_(demo_names))
        ).all():
            has_readings = db.scalar(
                select(AirQualityReading.id).where(AirQualityReading.location_id == loc.id).limit(1)
            )
            if has_readings is None:
                db.delete(loc)
                removed_locations += 1

        db.commit()
        return removed_readings, removed_locations
    finally:
        db.close()


def seed_demo_data() -> Tuple[int, int]:
    """Seed simulated monitoring locations and 7 days of 3-hourly demonstration readings."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Clear previous demo records before re-seeding to remain idempotent
        db.execute(delete(AirQualityReading).where(AirQualityReading.is_demo.is_(True)))
        db.commit()

        locations_created = 0
        readings_to_insert: List[AirQualityReading] = []

        now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
        start_time = now - timedelta(days=7)

        for loc_idx, spec in enumerate(DEMO_LOCATIONS_SPEC):
            loc = db.scalar(
                select(MonitoringLocation).where(
                    MonitoringLocation.location_name == spec["location_name"]
                )
            )
            if loc is None:
                loc = MonitoringLocation(
                    location_name=spec["location_name"],
                    city=spec["city"],
                    state=spec["state"],
                    country=spec["country"],
                    latitude=spec["latitude"],
                    longitude=spec["longitude"],
                    description=spec["description"],
                    is_active=True,
                )
                db.add(loc)
                db.flush()
                locations_created += 1

            # 56 intervals = 7 days * 8 (3-hour intervals per day)
            for step in range(56):
                ts = start_time + timedelta(hours=step * 3)
                hour = ts.hour
                day_index = step // 8

                # Diurnal curve: morning (09:00) and evening (21:00) peaks
                diurnal = 1.0 + 0.24 * math.sin((hour - 5) * math.pi / 12.0)
                day_wave = 1.0 + 0.08 * math.cos((day_index + loc_idx) * 0.9)

                pm25 = round(spec["base_pm25"] * diurnal * day_wave, 1)
                pm10 = round(spec["base_pm10"] * diurnal * day_wave, 1)

                # Deliberate statistical spike for anomaly detection demonstration
                if spec["spike_day"] == day_index and (step % 8) in (3, 4):
                    pm25 = round(pm25 * 1.85, 1)
                    pm10 = round(pm10 * 1.75, 1)

                # Leave a subset of optional temperature/humidity as None to preserve missing-data realism
                temp = round(23.0 + 5.5 * math.sin((hour - 8) * math.pi / 12.0), 1) if step % 7 != 0 else None
                humidity = round(54.0 - 12.0 * math.sin((hour - 8) * math.pi / 12.0), 1) if step % 9 != 0 else None

                readings_to_insert.append(
                    AirQualityReading(
                        location_id=loc.id,
                        pm25=pm25,
                        pm10=pm10,
                        temperature=temp,
                        humidity=humidity,
                        recorded_at=ts,
                        data_source=DEMO_SOURCE_TAG,
                        is_demo=True,
                    )
                )

        db.add_all(readings_to_insert)
        db.commit()
        return locations_created, len(readings_to_insert)
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed or clear NEXORA demonstration data.")
    parser.add_argument(
        "--clear-demo",
        action="store_true",
        help="Remove all simulated demonstration data (is_demo=true).",
    )
    args = parser.parse_args()

    if args.clear_demo:
        r_count, l_count = clear_demo_data()
        print(f"Removed {r_count} demonstration readings and {l_count} demo-only locations.")
    else:
        l_count, r_count = seed_demo_data()
        print(
            f"Seeded {r_count} DEMONSTRATION readings (is_demo=True) "
            f"across {len(DEMO_LOCATIONS_SPEC)} locations ({l_count} newly created)."
        )


if __name__ == "__main__":
    main()
