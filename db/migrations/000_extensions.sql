-- Extensions required by GearNear.
-- Run as superuser before any schema/table creation.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid(), crypt()
CREATE EXTENSION IF NOT EXISTS "postgis";    -- geography/geometry types + spatial indexes
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- GIN trigram indexes for ILIKE / full-text search
