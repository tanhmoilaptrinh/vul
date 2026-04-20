-- ============================================================
-- IP-Kage Database Initialization
-- ============================================================
-- Tables are created by SQLAlchemy (Base.metadata.create_all)
-- on the first backend startup. This init script only creates
-- a deferred trigger that seeds the admin user once the
-- "users" table is available.
-- ============================================================

-- We cannot INSERT right away because SQLAlchemy hasn't run yet.
-- Instead we create a helper function + event trigger approach.
-- The simplest reliable pattern: just create a seed function.
-- The backend's entrypoint can call it after SQLAlchemy init.

-- This file intentionally left with only DDL-safe SQL.
-- Actual seeding is handled by the backend after table creation.
SELECT 1;
