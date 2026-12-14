#!/usr/bin/env bash
# Seed a LOCAL MovieBook backend with demo data through the real REST API.
# Safe to re-run: existing users, movies, theatres and shows are skipped.
#
# Usage:  scripts/seed-local.sh
# Env:    API   (default http://localhost:8081/api)
#         PGHOST PGPORT PGUSER PGDATABASE PGPASSWORD for promoting the admin with psql
#         (defaults: localhost 5433 moviebook moviebook; the password is read from
#          src/main/resources/application-local.properties if PGPASSWORD is unset)
# Needs:  curl, jq, psql
set -euo pipefail

API="${API:-http://localhost:8081/api}"
export PGHOST="${PGHOST:-localhost}" PGPORT="${PGPORT:-5433}" PGUSER="${PGUSER:-moviebook}" PGDATABASE="${PGDATABASE:-moviebook}"
LOCAL_PROPS="$(dirname "$0")/../src/main/resources/application-local.properties"
if [[ -z "${PGPASSWORD:-}" && -f "$LOCAL_PROPS" ]]; then
  PGPASSWORD="$(grep '^spring.datasource.password=' "$LOCAL_PROPS" | cut -d= -f2-)"
fi
export PGPASSWORD
PSQL="$(command -v psql || echo /opt/homebrew/opt/postgresql@16/bin/psql)"

# Demo accounts (local demo data only, not real credentials)
CUSTOMER_EMAIL="rahul@test.com";  CUSTOMER_PASSWORD="Customer@123"
ADMIN_EMAIL="admin@test.com";     ADMIN_PASSWORD="Admin@1234"

post() { curl -s -o /dev/null -w "%{http_code}" -X POST "$API$1" -H "Content-Type: application/json" -d "$2"; }

register() {
  local code
  code=$(post /auth/register "{\"name\":\"$1\",\"email\":\"$2\",\"password\":\"$3\"}")
  echo "register $2 -> HTTP $code (409 = already exists)"
}

echo "== Users"
register "Rahul Sharma" "$CUSTOMER_EMAIL" "$CUSTOMER_PASSWORD"
register "Admin" "$ADMIN_EMAIL" "$ADMIN_PASSWORD"
"$PSQL" -w -q -c "UPDATE users SET role='ADMIN' WHERE email='$ADMIN_EMAIL';"
echo "promoted $ADMIN_EMAIL to ADMIN"

echo "== Movies"
create_movie() { # title genre language duration description
  local id
  id=$(curl -s "$API/movies" | jq -r --arg t "$1" '.[] | select(.title==$t) | .id' | head -1)
  if [[ -z "$id" ]]; then
    id=$(curl -s -X POST "$API/movies" -H "Content-Type: application/json" \
      -d "$(jq -n --arg t "$1" --arg g "$2" --arg l "$3" --argjson d "$4" --arg desc "$5" \
        '{title:$t, genre:$g, language:$l, duration:$d, description:$desc}')" | jq -r .id)
    echo "created movie $1 (id $id)" >&2
  else
    echo "movie $1 exists (id $id)" >&2
  fi
  echo "$id"
}
M1=$(create_movie "Interstellar" "Sci-Fi" "English" 169 "A team of explorers travels through a wormhole in space to ensure humanity's survival.")
M2=$(create_movie "The Dark Knight" "Action" "English" 152 "Batman faces the Joker, a criminal mastermind who wants to plunge Gotham into anarchy.")
M3=$(create_movie "Parasite" "Thriller" "Korean" 132 "Greed and class discrimination threaten the bond between two very different families.")

echo "== Theatres"
create_theatre() { # name location
  local id
  id=$(curl -s "$API/theatres" | jq -r --arg n "$1" '.[] | select(.name==$n) | .id' | head -1)
  if [[ -z "$id" ]]; then
    id=$(curl -s -X POST "$API/theatres" -H "Content-Type: application/json" \
      -d "$(jq -n --arg n "$1" --arg l "$2" '{name:$n, location:$l}')" | jq -r .id)
    echo "created theatre $1 (id $id)" >&2
  else
    echo "theatre $1 exists (id $id)" >&2
  fi
  echo "$id"
}
T1=$(create_theatre "PVR Nexus Mall" "Kukatpally, Hyderabad")
T2=$(create_theatre "INOX GVK One" "Banjara Hills, Hyderabad")

echo "== Shows (next 3 days, 30 seats each: rows A-C x 10)"
MOVIES=("$M1" "$M2" "$M3")
SLOTS=("10:00" "13:00" "15:30" "18:00" "21:00" "22:30")
created=0; skipped=0
for day in 0 1 2; do
  date=$(date -v+"${day}"d +%F 2>/dev/null || date -d "+$day day" +%F)
  for theatre in "$T1" "$T2"; do
    for i in 0 1 2; do
      for slot in "${SLOTS[$((i * 2))]}" "${SLOTS[$((i * 2 + 1))]}"; do
        code=$(post /shows "{\"movieId\":${MOVIES[$i]},\"theatreId\":$theatre,\"showDate\":\"$date\",\"showTime\":\"$slot\",\"rows\":3,\"seatsPerRow\":10}")
        if [[ "$code" == "201" ]]; then created=$((created + 1)); else skipped=$((skipped + 1)); fi
      done
    done
  done
done
echo "shows created: $created, skipped (already existed): $skipped"

echo "== Check: every show has 30 seats"
curl -s "$API/shows" | jq -r '.[] | select(.totalSeats != 30) | "show \(.id) has \(.totalSeats) seats"' | grep . \
  && echo "WARNING: some shows do not have 30 seats" || echo "OK: all shows have 30 seats"
