import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { migrateSQLRowIDs } from '@payloadcms/db-postgres/migration-utils'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await migrateSQLRowIDs({ db, plan: {
    "createStatements": [
      "CREATE TABLE \"__payload_rows_1\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"created_at\" timestamp(3) with time zone,\n\t\"expires_at\" timestamp(3) with time zone NOT NULL,\n\t\"refresh_count\" numeric,\n\t\"refreshed_at\" timestamp(3) with time zone,\n\t\"label\" varchar,\n\t\"type\" varchar,\n\t\"metadata\" jsonb,\n\t\"_uuid\" varchar NOT NULL\n);\n",
      "CREATE TABLE \"__payload_rows_3\" (\n\t\"_order\" integer NOT NULL,\n\t\"_parent_id\" integer NOT NULL,\n\t\"id\" serial PRIMARY KEY NOT NULL,\n\t\"created_at\" timestamp(3) with time zone,\n\t\"expires_at\" timestamp(3) with time zone NOT NULL,\n\t\"refresh_count\" numeric,\n\t\"refreshed_at\" timestamp(3) with time zone,\n\t\"label\" varchar,\n\t\"type\" varchar,\n\t\"metadata\" jsonb,\n\t\"_uuid\" varchar NOT NULL\n);\n",
      "ALTER TABLE \"__payload_rows_1\" ADD CONSTRAINT \"admins_sessions_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"admins\"(\"id\") ON DELETE cascade ON UPDATE no action;",
      "ALTER TABLE \"__payload_rows_3\" ADD CONSTRAINT \"users_sessions_parent_id_fk\" FOREIGN KEY (\"_parent_id\") REFERENCES \"public\".\"users\"(\"id\") ON DELETE cascade ON UPDATE no action;"
    ],
    "dialect": "postgresql",
    "idType": "number",
    "indexStatements": [
      "CREATE INDEX \"admins_sessions_order_idx\" ON \"admins_sessions\" USING btree (\"_order\");",
      "CREATE INDEX \"admins_sessions_parent_id_idx\" ON \"admins_sessions\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"admins_sessions_parent_uuid_idx\" ON \"admins_sessions\" USING btree (\"_parent_id\",\"_uuid\");",
      "CREATE INDEX \"users_sessions_order_idx\" ON \"users_sessions\" USING btree (\"_order\");",
      "CREATE INDEX \"users_sessions_parent_id_idx\" ON \"users_sessions\" USING btree (\"_parent_id\");",
      "CREATE UNIQUE INDEX \"users_sessions_parent_uuid_idx\" ON \"users_sessions\" USING btree (\"_parent_id\",\"_uuid\");"
    ],
    "tables": [
      {
        "name": "admins_sessions",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "created_at",
          "expires_at",
          "refresh_count",
          "refreshed_at",
          "label",
          "type",
          "metadata",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.admins_sessions",
        "knownIndexes": [
          "admins_sessions_order_idx",
          "admins_sessions_parent_id_idx"
        ],
        "mapping": "__payload_row_map_0",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_1"
      },
      {
        "name": "users_sessions",
        "columns": [
          "_order",
          "_parent_id",
          "id",
          "created_at",
          "expires_at",
          "refresh_count",
          "refreshed_at",
          "label",
          "type",
          "metadata",
          "_uuid"
        ],
        "conversion": {
          "newType": "serial",
          "oldType": "varchar"
        },
        "foreignKeys": [],
        "key": "public.users_sessions",
        "knownIndexes": [
          "users_sessions_order_idx",
          "users_sessions_parent_id_idx"
        ],
        "mapping": "__payload_row_map_2",
        "schema": "",
        "serialColumns": [
          "id"
        ],
        "temporary": "__payload_rows_3"
      }
    ]
  } })
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
    // Migration code
}
