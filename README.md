# MovieBook – Movie Ticket Booking System

A movie ticket booking app with a Spring Boot backend and a React frontend.

## Run locally (database + backend + frontend)

One-time setup on macOS (Homebrew):

```bash
brew install postgresql@16
# If another PostgreSQL already uses port 5432, set `port = 5433` in
# /opt/homebrew/var/postgresql@16/postgresql.conf (this guide uses 5433).
brew services start postgresql@16
psql -h localhost -p 5433 -d postgres -c "CREATE USER moviebook WITH PASSWORD '<choose-a-password>';"
psql -h localhost -p 5433 -d postgres -c "CREATE DATABASE moviebook OWNER moviebook;"
```

Create `src/main/resources/application-local.properties`. It is git-ignored, so never commit it:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5433/moviebook
spring.datasource.username=moviebook
spring.datasource.password=<choose-a-password>
spring.jpa.hibernate.ddl-auto=update
# use 8080 unless something else already listens there
server.port=8081
```

Create `frontend/.env.local` (also git-ignored):

```
VITE_API_BASE_URL=http://localhost:8081/api
VITE_USE_MOCK=false
```

Start everything, each in its own terminal:

```bash
# (a) database
brew services start postgresql@16

# (b) backend: Spring Boot on http://localhost:8081, tables are created automatically
./mvnw spring-boot:run -DskipTests -Dspring-boot.run.profiles=local

# (c) frontend: Vite on http://localhost:5174
cd frontend && npm install && npm run dev -- --port 5174
```

Seed demo data once the backend is up. The script is safe to re-run. It creates 3 movies, 2 theatres and 36 shows over the next 3 days, each show with 30 seats:

```bash
scripts/seed-local.sh            # API defaults to http://localhost:8081/api
```

Demo logins created by the seed script:

| Role     | Email          | Password     |
| -------- | -------------- | ------------ |
| Customer | rahul@test.com | Customer@123 |
| Admin    | admin@test.com | Admin@1234   |

The admin is a normal registered user whose `users.role` is set to `ADMIN` by the script, using psql.

> **Auth is demo-level.** `POST /api/auth/login` returns a random token that the backend does not check, and passwords are stored as plain text. Admin-only pages are protected only in the frontend. Add Spring Security, JWT and BCrypt before any real deployment.

## Frontend

**Stack:** Vite, React (JavaScript), React Router, Axios, Context API (auth) and plain CSS (`src/styles/*.css`).

### Run it

```bash
cd frontend && npm install && npm run dev
```

The app runs at http://localhost:5173.

### Mock mode

The frontend works **without the backend**. Create `frontend/.env.local` with:

```
VITE_USE_MOCK=true
```

In mock mode every service in `src/services` reads and changes an in-memory database (`src/mocks/mockData.js`). It is saved to localStorage, so bookings, cancellations and admin changes survive a refresh. It resets each day.

To use the real API, copy `frontend/.env.example` to `frontend/.env.local`:

```
VITE_API_BASE_URL=http://localhost:8080/api
VITE_USE_MOCK=false
```

Every HTTP call lives in `src/services/*Service.js`, so a change to a response shape only needs a fix in one file.

### Demo logins (mock mode)

| Email            | Role     | Password     |
| ---------------- | -------- | ------------ |
| rahul@test.com   | Customer | any password |
| admin@test.com   | Admin    | any password |

Any other email also works: emails that start with `admin` get the ADMIN role, all others are CUSTOMER.

### Routes

| Path                | Page                        | Access   |
| ------------------- | --------------------------- | -------- |
| `/`                 | Home                        | Public   |
| `/login`            | Login                       | Public   |
| `/register`         | Register                    | Public   |
| `/movies`           | Movies (search + genres)    | Public   |
| `/movies/:id`       | Movie details               | Public   |
| `/shows/:movieId`   | Date, theatre and show time | Customer |
| `/seats/:showId`    | Seat selection              | Customer |
| `/booking/:id`      | Booking confirmation ticket | Customer |
| `/my-bookings`      | My bookings and cancel      | Customer |
| `/admin`            | Admin dashboard             | Admin    |
| `/admin/movies`     | Manage movies               | Admin    |
| `/admin/theatres`   | Manage theatres             | Admin    |
| `/admin/shows`      | Manage shows                | Admin    |
| `/admin/bookings`   | All bookings                | Admin    |

### Business rules

- Every ticket costs a fixed Rs 150. Each booking is for one seat.
- A seat cannot be booked twice for the same show. If someone else takes it first, the user sees an error and the seat map refreshes.
- Cancelling a booking frees the seat. There is no payment step and no QR code.
