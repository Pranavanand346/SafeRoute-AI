"""Tile-based, idempotent OSM road-segment ingestion for Chennai–Chengalpattu corridor."""

import argparse
import asyncio
import logging
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db.database import Base, SessionLocal, engine
from app.db.models import RoadSegment
from app.services.osm_extractor import fetch_osm_segments

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Chennai – Tambaram – Chengalpattu corridor tiles (south, west, north, east)
CORRIDOR_TILES = [
    (12.66, 79.94, 12.76, 80.04),
    (12.76, 79.98, 12.86, 80.10),
    (12.86, 80.04, 12.96, 80.16),
    (12.96, 80.10, 13.08, 80.24),
]


async def ingest_tile_with_retry(tile, retries: int = 3):
    s, w, n, e = tile
    for attempt in range(1, retries + 1):
        try:
            return await fetch_osm_segments(south=s, west=w, north=n, east=e, limit=150)
        except Exception as exc:
            logger.warning("Tile %s attempt %d failed: %s", tile, attempt, exc)
            if attempt < retries:
                await asyncio.sleep(2.0 * attempt)
    return []


async def main(dry_run: bool = False) -> None:
    if not dry_run:
        Base.metadata.create_all(bind=engine, checkfirst=True)
    db = SessionLocal()
    existing_ids = {r[0] for r in db.query(RoadSegment.osm_way_id).all() if r[0]}
    total_inserted = 0
    total_skipped = 0
    missing_surface = 0

    for tile in CORRIDOR_TILES:
        logger.info("Fetching OSM tile %s (dry_run=%s)...", tile, dry_run)
        segments = await ingest_tile_with_retry(tile)
        tile_inserted = 0
        for seg in segments:
            if seg["osm_way_id"] in existing_ids:
                total_skipped += 1
                continue
            if not seg.get("surface"):
                missing_surface += 1
            if not dry_run:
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
            existing_ids.add(seg["osm_way_id"])
            tile_inserted += 1
        if not dry_run:
            db.commit()
        total_inserted += tile_inserted
        logger.info("Tile %s: new=%d", tile, tile_inserted)
        await asyncio.sleep(1.5)

    db.close()
    logger.info(
        "Done (dry_run=%s). New=%d, Skipped=%d, MissingSurface=%d",
        dry_run,
        total_inserted,
        total_skipped,
        missing_surface,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Preview without writing to DB")
    args = parser.parse_args()
    asyncio.run(main(dry_run=args.dry_run))
