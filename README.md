# MovieBook – Movie Ticket Booking System

A movie ticket booking app with a Spring Boot backend and a React frontend.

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
