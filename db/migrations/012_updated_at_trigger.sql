-- Reusable trigger function + per-table triggers for updated_at maintenance.
-- Safe to re-run: CREATE OR REPLACE + DROP IF EXISTS before each CREATE TRIGGER.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

-- identity.users
DROP TRIGGER IF EXISTS trg_users_updated_at ON identity.users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON identity.users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- identity.supplier_profiles
DROP TRIGGER IF EXISTS trg_supplier_profiles_updated_at ON identity.supplier_profiles;
CREATE TRIGGER trg_supplier_profiles_updated_at
    BEFORE UPDATE ON identity.supplier_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- catalog.items
DROP TRIGGER IF EXISTS trg_items_updated_at ON catalog.items;
CREATE TRIGGER trg_items_updated_at
    BEFORE UPDATE ON catalog.items
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- booking.bookings
DROP TRIGGER IF EXISTS trg_bookings_updated_at ON booking.bookings;
CREATE TRIGGER trg_bookings_updated_at
    BEFORE UPDATE ON booking.bookings
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- logistics.deliveries
DROP TRIGGER IF EXISTS trg_deliveries_updated_at ON logistics.deliveries;
CREATE TRIGGER trg_deliveries_updated_at
    BEFORE UPDATE ON logistics.deliveries
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- admin.platform_config
DROP TRIGGER IF EXISTS trg_platform_config_updated_at ON admin.platform_config;
CREATE TRIGGER trg_platform_config_updated_at
    BEFORE UPDATE ON admin.platform_config
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- admin.feature_flags
DROP TRIGGER IF EXISTS trg_feature_flags_updated_at ON admin.feature_flags;
CREATE TRIGGER trg_feature_flags_updated_at
    BEFORE UPDATE ON admin.feature_flags
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
