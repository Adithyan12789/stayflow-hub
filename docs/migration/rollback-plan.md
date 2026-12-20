# Rollback plan

The code rollback is to the pre-migration revision and its prior image tags. Keep the MongoDB source database, backups, and credentials unchanged until the PostgreSQL cutover is approved and validated. The SQL migrations create new tables and do not drop or alter MongoDB data.

For development, stop the migrated app and switch back to the prior code/image with its MongoDB configuration. Do not run an automatic down migration: imported PostgreSQL rows may have received application writes, and removing tables could lose them. For any production cutover, pause writes or define a reconciliation method, take a fresh MongoDB backup, verify PostgreSQL counts/relationships, retain a tested prior image, and document the decision point for routing traffic back. Those steps require a separate operational approval.
