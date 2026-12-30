import sqlite3
conn = sqlite3.connect("saferoute_dev.db")
cols = [r[1] for r in conn.execute("PRAGMA table_info(hazard_reports)").fetchall()]
stmts = [
    ("road_name", "ALTER TABLE hazard_reports ADD COLUMN road_name VARCHAR(255)"),
    ("landmark", "ALTER TABLE hazard_reports ADD COLUMN landmark VARCHAR(255)"),
    ("address", "ALTER TABLE hazard_reports ADD COLUMN address VARCHAR(512)"),
    ("severity", "ALTER TABLE hazard_reports ADD COLUMN severity VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'"),
    ("photo_urls", "ALTER TABLE hazard_reports ADD COLUMN photo_urls JSON"),
    ("idempotency_key", "ALTER TABLE hazard_reports ADD COLUMN idempotency_key VARCHAR(64)"),
    ("confirmations_count", "ALTER TABLE hazard_reports ADD COLUMN confirmations_count INTEGER NOT NULL DEFAULT 0"),
    ("expires_at", "ALTER TABLE hazard_reports ADD COLUMN expires_at DATETIME"),
]
for c, sql in stmts:
    if c not in cols:
        conn.execute(sql)
conn.commit()
conn.close()
print("SQLite hazard_reports columns synced.")
