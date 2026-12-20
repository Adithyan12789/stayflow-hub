# Data import procedure

Use `npm run db:inspect-mongo` for read-only structural discovery. It reports collection names, counts, sample field names, indexes, and duplicate groups without outputting record values.

Use `npm run db:import-mongo` only after setting `MIGRATION_TARGET=development` and confirming `NODE_ENV` is not `production`. The importer refuses to start otherwise. It reads MongoDB and inserts into PostgreSQL; it never deletes or updates source records. Stable IDs and `ON CONFLICT DO NOTHING` allow retrying partial imports. A failure report contains collection and source IDs so specific records can be reviewed.

The current importer does not claim data verification: no MongoDB or Neon credentials were used during implementation. Run it against isolated development copies, review counts and relationship gaps, and only then prepare a production migration separately.
