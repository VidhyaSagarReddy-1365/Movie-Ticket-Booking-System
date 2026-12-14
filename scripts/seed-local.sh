#!/usr/bin/env bash
# Seed a LOCAL MovieBook backend with demo data through the real REST API.
# Safe to re-run: existing users, movies, theatres and shows are skipped, never duplicated.
#
# Usage:  scripts/seed-local.sh            # add whatever is missing
#         scripts/seed-local.sh --reset    # first EMPTY all MovieBook tables (local DB only)
# Env:    API   (default http://localhost:8081/api)
#         PGHOST PGPORT PGUSER PGDATABASE PGPASSWORD for psql
#         (defaults: localhost 5433 moviebook moviebook; the password is read from
#          src/main/resources/application-local.properties if PGPASSWORD is unset)
# Needs:  curl, jq, psql, and the backend running.
#
# Movies, genres, durations and descriptions below are SAMPLE DATA that admins can edit.
set -euo pipefail

API="${API:-http://localhost:8081/api}"
export PGHOST="${PGHOST:-localhost}" PGPORT="${PGPORT:-5433}" PGUSER="${PGUSER:-moviebook}" PGDATABASE="${PGDATABASE:-moviebook}"
LOCAL_PROPS="$(dirname "$0")/../src/main/resources/application-local.properties"
if [[ -z "${PGPASSWORD:-}" && -f "$LOCAL_PROPS" ]]; then
  PGPASSWORD="$(grep '^spring.datasource.password=' "$LOCAL_PROPS" | cut -d= -f2-)"
fi
export PGPASSWORD
PSQL="$(command -v psql || echo /opt/homebrew/opt/postgresql@16/bin/psql)"
sql() { "$PSQL" -w -q -v ON_ERROR_STOP=1 -c "$1"; }

# Demo accounts (local demo data only, not real credentials)
CUSTOMER_EMAIL="rahul@test.com";  CUSTOMER_PASSWORD="Customer@123"
ADMIN_EMAIL="admin@test.com";     ADMIN_PASSWORD="Admin@1234"

if [[ "${1:-}" == "--reset" ]]; then
  if [[ "$PGHOST" != "localhost" && "$PGHOST" != "127.0.0.1" ]]; then
    echo "Refusing to reset a non-local database ($PGHOST)." >&2
    exit 1
  fi
  echo "== Reset: emptying all MovieBook tables in $PGDATABASE on $PGHOST:$PGPORT"
  sql "TRUNCATE bookings, seats, shows, movies, theatres, users RESTART IDENTITY CASCADE;"
fi

json() { curl -s -H "Content-Type: application/json" "$@"; }
status() { curl -s -o /dev/null -w "%{http_code}" -H "Content-Type: application/json" "$@"; }

echo "== Users"
for user in "Rahul Sharma|$CUSTOMER_EMAIL|$CUSTOMER_PASSWORD" "Admin|$ADMIN_EMAIL|$ADMIN_PASSWORD"; do
  IFS='|' read -r name email password <<<"$user"
  code=$(status -X POST "$API/auth/register" -d "$(jq -n --arg n "$name" --arg e "$email" --arg p "$password" '{name:$n,email:$e,password:$p}')")
  echo "register $email -> HTTP $code (201 created, 409 already exists)"
done
sql "UPDATE users SET role='ADMIN' WHERE email='$ADMIN_EMAIL';"
TOKEN=$(json -X POST "$API/auth/login" -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}" | jq -r '.token // empty')
[[ -n "$TOKEN" ]] || { echo "Admin login failed" >&2; exit 1; }
AUTH=(-H "Authorization: Bearer $TOKEN")
echo "logged in as admin $ADMIN_EMAIL"

echo "== Theatres"
theatre_id() { # name location -> id (created if missing)
  local id
  id=$(json "$API/theatres" | jq -r --arg n "$1" '.[] | select(.name==$n) | .id' | head -1)
  if [[ -z "$id" ]]; then
    id=$(json "${AUTH[@]}" -X POST "$API/theatres" -d "$(jq -n --arg n "$1" --arg l "$2" '{name:$n,location:$l}')" | jq -r .id)
    echo "created theatre $1 (id $id)" >&2
  fi
  echo "$id"
}
PVR=$(theatre_id "PVR Nexus Mall" "Kukatpally, Hyderabad")
INOX=$(theatre_id "INOX GVK One" "Banjara Hills, Hyderabad")
CINEPOLIS=$(theatre_id "Cinepolis Mantra Mall" "Attapur, Hyderabad")
echo "theatres: PVR=$PVR INOX=$INOX Cinepolis=$CINEPOLIS"

echo "== Movies"
movie_id() { # title genre language duration description -> id (created if missing)
  local id
  id=$(json "$API/movies" | jq -r --arg t "$1" '.[] | select(.title==$t) | .id' | head -1)
  if [[ -z "$id" ]]; then
    id=$(json "${AUTH[@]}" -X POST "$API/movies" -d "$(jq -n --arg t "$1" --arg g "$2" --arg l "$3" --argjson d "$4" --arg desc "$5" \
      '{title:$t, genre:$g, language:$l, duration:$d, description:$desc}')" | jq -r .id)
    echo "created movie $1 (id $id)" >&2
  fi
  echo "$id"
}
AVENGERS=$(movie_id "Avengers: Doomsday" "Action/Sci-Fi" "English" 150 \
  "A scattered team of heroes must find a way to stand together again when a powerful enemy threatens every world they protect.")
DUNE3=$(movie_id "Dune: Part Three" "Sci-Fi/Adventure" "English" 160 \
  "The desert saga moves into a new chapter as old alliances crack and the struggle for a vast empire reaches its next generation.")
VRUSHAKARMA=$(movie_id "Vrushakarma" "Action/Thriller" "Telugu" 145 \
  "A determined outsider is drawn into a dangerous fight over land, loyalty and revenge in a town that has learned to live in fear.")
INTERSTELLAR=$(movie_id "Interstellar" "Sci-Fi" "English" 169 \
  "A team of explorers travels through a wormhole in space to ensure humanity's survival.")
DARK_KNIGHT=$(movie_id "The Dark Knight" "Action" "English" 152 \
  "Batman faces the Joker, a criminal mastermind who wants to plunge Gotham into anarchy.")
PARASITE=$(movie_id "Parasite" "Thriller" "Korean" 132 \
  "Greed and class discrimination threaten the bond between two very different families.")

echo "== Shows (today and the next 2 days; the backend gives every show 30 seats A1-C10)"
# The three new releases get the standard slots, one theatre each (a theatre can run one show per slot).
# The older titles run at other times so nothing clashes.
SCHEDULE=(
  "$AVENGERS|$PVR|10:00 14:00 18:00 21:30"
  "$DUNE3|$INOX|10:00 14:00 18:00 21:30"
  "$VRUSHAKARMA|$CINEPOLIS|10:00 14:00 18:00 21:30"
  "$INTERSTELLAR|$PVR|12:00 16:00"
  "$DARK_KNIGHT|$INOX|12:00 16:00"
  "$PARASITE|$CINEPOLIS|12:00 16:00"
)
created=0; existed=0; past=0
for day in 0 1 2; do
  date=$(date -v+"${day}"d +%F 2>/dev/null || date -d "+$day day" +%F)
  for entry in "${SCHEDULE[@]}"; do
    IFS='|' read -r movie theatre times <<<"$entry"
    for time in $times; do
      code=$(status "${AUTH[@]}" -X POST "$API/shows" \
        -d "{\"movieId\":$movie,\"theatreId\":$theatre,\"showDate\":\"$date\",\"showTime\":\"$time\"}")
      case "$code" in
        201) created=$((created + 1)) ;;
        409) existed=$((existed + 1)) ;;
        400) past=$((past + 1)) ;;   # slot already started today
        *) echo "unexpected HTTP $code for movie $movie theatre $theatre $date $time" >&2 ;;
      esac
    done
  done
done
echo "shows created: $created, already existed: $existed, skipped (time already passed today): $past"

echo "== Check: every show has 30 seats"
bad=$(json "$API/shows" | jq '[.[] | select(.totalSeats != 30)] | length')
total=$(json "$API/shows" | jq 'length')
if [[ "$bad" == "0" ]]; then echo "OK: all $total shows have 30 seats"; else echo "WARNING: $bad of $total shows do not have 30 seats"; fi
