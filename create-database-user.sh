#!/bin/sh
# Creates the database user of the backend: "kolay-backend".
#
# Postgres runs this file by itself, but only once: at its very first start, when the database is
# still empty. The main user "postgres" controls the whole database server, so the backend doesn't
# get that one. Its own user owns only the shop database (decision B37).
psql -v ON_ERROR_STOP=1 -v password="$BACKEND_DB_PASSWORD" -U "$POSTGRES_USER" -d "$POSTGRES_DB" <<'SQL'
CREATE ROLE "kolay-backend" LOGIN PASSWORD :'password';
ALTER DATABASE medusa OWNER TO "kolay-backend";
SQL
