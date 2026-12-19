"""Ingest real OSM road segments for the Chennai-Chengalpattu-Tindivanam corridor."""

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.database import Base, SessionLocal, engine
from app.db.models import RoadSegment
from app.services.osm_extractor import fetch_osm_segments


async def main() -> None:
    Base.metadata.create_all(bind=engine)
    print("Fetching real OSM road segments for Chengalpattu / NH-32 corridor...")
    segments = await fetch_osm_segments()
    print(f"Fetched {len(segments)} real OSM ways.")

    db = SessionLocal()
    inserted = 0
    for seg in segments:
        exists = db.query(RoadSegment).filter(RoadSegment.osm_way_id == seg["osm_way_id"]).first()
        if exists:
            continue
        db.add(
            RoadSegment(
                osm_way_id=seg["osm_way_id"],
                name=seg["name"],
                highway_type=seg["highway_type"],
                surface=seg["surface"],
                lanes=seg["lanes"],
                width_m=seg["width_m"],
                is_bridge=seg["is_bridge"],
                curvature_score=seg["curvature_score"],
                geom=seg["geom_wkt"],
            )
        )
        inserted += 1
    db.commit()
    db.close()
    print(f"Inserted {inserted} new road segments into database.")
    if segments:
        sample = {k: v for k, v in segments[0].items() if k != "coords"}
        print("Sample extracted segment:", json.dumps(sample, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
