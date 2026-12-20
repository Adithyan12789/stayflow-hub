# MongoDB source migration status

MongoDB is no longer used by the running StayFlow backend. The native driver remains as a development-only source reader for the PostgreSQL import. The old application repository with fallback writes has been removed so it cannot be mistaken for the active persistence layer.

Use [the migration guide](docs/migration/mongodb-to-postgresql.md) and [data import procedure](docs/migration/data-migration.md) for read-only inspection, development import, verification, and rollback steps. No source database has been read or modified during this code change, and no data cutover has been verified.
