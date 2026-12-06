#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  --set=auth_password="$AUTH_DB_PASSWORD" --set=campaign_password="$CAMPAIGN_DB_PASSWORD" --set=donation_password="$DONATION_DB_PASSWORD" <<'SQL'
CREATE USER auth_user WITH PASSWORD :'auth_password';
CREATE USER campaign_user WITH PASSWORD :'campaign_password';
CREATE USER donation_user WITH PASSWORD :'donation_password';
CREATE DATABASE auth_db OWNER auth_user;
CREATE DATABASE campaign_db OWNER campaign_user;
CREATE DATABASE donation_db OWNER donation_user;
REVOKE CONNECT ON DATABASE auth_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE campaign_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE donation_db FROM PUBLIC;
GRANT CONNECT ON DATABASE auth_db TO auth_user;
GRANT CONNECT ON DATABASE campaign_db TO campaign_user;
GRANT CONNECT ON DATABASE donation_db TO donation_user;
SQL
