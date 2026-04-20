#!/bin/sh
set -e

echo "Waiting for database to be ready..."
until python -c "
import psycopg2, os, sys
try:
    conn = psycopg2.connect(os.environ['DATABASE_URL'], connect_timeout=3)
    conn.close()
    sys.exit(0)
except Exception as e:
    print(f'DB not ready: {e}')
    sys.exit(1)
"; do
  sleep 2
done

echo "Database is ready."

# Run a small Python script that:
# 1. Creates all tables via SQLAlchemy
# 2. Seeds the default admin user
python - <<'PYEOF'
import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.environ["DATABASE_URL"]
engine = create_engine(DATABASE_URL)

# Import models so Base knows about all tables
from app.db.database import Base
import app.models.user
import app.models.trademark
import app.models.report
import app.models.notification
import app.models.otp
import app.models.workspace
import app.models.collaboration

# Create all tables
Base.metadata.create_all(bind=engine)
print("Tables created.")

# Seed admin user (password = "admin123", bcrypt hash)
ADMIN_HASH = "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW"
Session = sessionmaker(bind=engine)
with Session() as session:
    existing = session.execute(
        text("SELECT id FROM users WHERE email = 'admin@ipkage.local'")
    ).fetchone()
    if not existing:
        session.execute(text("""
            INSERT INTO users (email, name, password_hash, role, created_at, updated_at)
            VALUES ('admin@ipkage.local', 'System Admin', :hash, 'admin', NOW(), NOW())
        """), {"hash": ADMIN_HASH})
        session.commit()
        print("Admin user seeded: admin@ipkage.local / admin123")
    else:
        print("Admin user already exists.")
PYEOF

echo "Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
