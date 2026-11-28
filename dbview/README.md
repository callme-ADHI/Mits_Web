# dbview — Read-Only Cross-Tenant Database Explorer

`dbview` is a platform-level singleton application for exploring cross-tenant database records and relationships across all organizations.

## Security Architecture

1. **Database-Level Read-Only Enforcement**:
   Every database query executes through a dedicated Postgres role (`mits_readonly`) granted exclusively `SELECT` permissions. Attempted writes (`INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`) fail at the database layer.
2. **SuperAdmin Authentication Only**:
   Authenticated exclusively against the `SuperAdmin` table using timing-safe `bcrypt` comparisons with sliding-window rate limiting. Standard org-admin credentials cannot access this service.
3. **Sensitive Field Stripping**:
   Columns identified as sensitive (e.g., `passwordHash`, `secret`, `token`) are excluded from queries and stripped before leaving the server.

---

## One-Time PostgreSQL Setup

Run the following SQL commands in your PostgreSQL cluster (e.g. via `psql -U postgres -d mits_robotics`):

```sql
-- 1. Create dedicated read-only role with password
CREATE ROLE mits_readonly LOGIN PASSWORD 'readonly-secret-password-123';

-- 2. Grant connection and schema access
GRANT CONNECT ON DATABASE mits_robotics TO mits_readonly;
GRANT USAGE ON SCHEMA public TO mits_readonly;

-- 3. Grant SELECT on all existing tables
GRANT SELECT ON ALL TABLES IN SCHEMA public TO mits_readonly;

-- 4. Automatically grant SELECT on future tables created by migrations
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO mits_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE mits_user IN SCHEMA public GRANT SELECT ON TABLES TO mits_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT ON TABLES TO mits_readonly;
```

To verify the role is strictly read-only:
```bash
# SELECT works:
psql "postgresql://mits_readonly:readonly-secret-password-123@localhost:5432/mits_robotics" -c "SELECT count(*) FROM \"Organization\";"

# INSERT fails with: ERROR: permission denied for table Organization
psql "postgresql://mits_readonly:readonly-secret-password-123@localhost:5432/mits_robotics" -c "INSERT INTO \"Organization\" (id, name, slug, type) VALUES ('test', 'test', 'test', 'club');"
```

---

## Running the Application

1. Ensure dependencies are installed:
   ```bash
   npm --prefix dbview install
   ```

2. Run development server (runs on port 3005):
   ```bash
   npm --prefix dbview run dev
   ```

3. Typecheck and lint:
   ```bash
   npm --prefix dbview run typecheck
   npm --prefix dbview run lint
   ```
