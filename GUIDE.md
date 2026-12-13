# QueueBook: beginner guide, phase by phase

How a click travels:
**React page → Axios → Express route → middleware → controller → queue service / model → MongoDB**, and the answer comes back the same way.

Install and run commands are in `README.md`.

## Phase 1: Project setup
| File | Purpose |
| --- | --- |
| `package.json` | Shortcut commands for the whole project |
| `setup-env.js` | Creates `backend/.env` with random secrets |
| `.gitignore` | Keeps packages and secrets out of Git |
| `backend/package.json`, `frontend/package.json` | List of packages each side needs |
| `backend/.env.example` | Template of settings |
| `frontend/.env.example` | Optional API address for separate hosting |
| `frontend/vite.config.js` | Dev server; `proxy` sends `/api` to the backend |

**Test:** `npm run setup` finishes without errors.

## Phase 2: Frontend design and landing page
| File | Purpose |
| --- | --- |
| `frontend/index.html` | The single HTML page React draws into |
| `public/favicon.svg`, `src/assets/logo.svg` | Tab icon and logo |
| `src/main.jsx` | Starts React with the router and login state |
| `src/App.jsx` | Decides which page each address shows |
| `src/index.css` | Colours, cards, buttons, mobile layout |
| `components/Navbar.jsx`, `Footer.jsx` | Top menu (☰ on phones) and footer |
| `components/ServerCheck.jsx` | Warns if the website is not connected to its own server |
| `components/UI.jsx` | Loader, alerts, badges, pop-up window |
| `pages/Home.jsx`, `About.jsx`, `Contact.jsx` | Public pages |

Key lines:
- `--navy: #304b8e;` in `index.css`: change the colour once and the whole site follows.
- `<Route path="/events" element={<Events />} />`: address `/events` shows the Events page.
- `@media (max-width: 860px)`: rules used only on small screens.

**Test:** open the home page and narrow the window; the menu becomes ☰.

## Phase 3: Registration and login
| File | Purpose |
| --- | --- |
| `models/User.js` | What a user record looks like |
| `controllers/authController.js` | Register, login, profile, user list |
| `middleware/auth.js` | Checks the login token and the role |
| `pages/Login.jsx`, `Register.jsx` | The forms |
| `services/auth.jsx` | Remembers who is logged in |
| `services/api.js` | Axios setup; adds the token to requests |
| `components/Protected.jsx` | Redirects visitors away from private pages |

Key lines:
- `bcrypt.hash(password, 12)`: stores a scrambled password that cannot be reversed.
- `jwt.sign({ id: user._id }, ...)`: a signed pass showing who you are.
- `select: false`: the password hash is left out of normal database reads.
- `authorize('admin')`: the server, not just the screen, blocks non-admins.

**Test:** sign up, log out, log in. Visit `/admin` as a customer: you are sent home.

## Phase 4: Backend and database
| File | Purpose |
| --- | --- |
| `server.js` | Loads settings, connects, starts listening |
| `app.js` | Security headers, CORS, routes, error handling |
| `config/db.js` | MongoDB connection |
| `routes/index.js` | All API addresses and rate limits |
| `middleware/error.js` | Turns errors into clear messages |
| `utils/http.js` | Input checking helpers |
| `models/*.js` | Database shapes, validation and indexes |
| `scripts/seed.js` | Admin account and sample data |

MongoDB collections: users, services, events, appointmentslots, bookings, waitinglists, contactmessages.

Key lines:
- `express.json({ limit: '20kb' })`: reads request data and refuses huge bodies.
- `typeof body[field] !== 'string'`: blocks tricks like sending an object instead of an email.
- `ref: 'Service'`: links a slot to its service.

**Test:** open http://localhost:5050/api/health and expect `{"ok":true}`.

## Phase 5: Appointment booking
| File | Purpose |
| --- | --- |
| `models/Service.js`, `AppointmentSlot.js` | Services and their time slots |
| `controllers/serviceController.js` | Manage services, slots, availability |
| `pages/Services.jsx` | Search and filter services |
| `pages/BookAppointment.jsx` | Pick a date and time and book |
| `services/useFetch.js` | Loads data and refreshes it |
| `services/format.js` | Dates, money, status text |
| `components/Confirmation.jsx` | Booking reference pop-up |

**Test:** Services → See available times → Book. A reference like `QB-261213-1A2B3C4D` appears.

## Phase 6: Tickets and the FCFS queue
| File | Purpose |
| --- | --- |
| `services/queue.js` | The heart: locking, booking, cancelling, promotion |
| `models/Booking.js`, `WaitingList.js` | Bookings and the line |
| `models/Event.js`, `controllers/eventController.js` | Events and tickets |
| `controllers/bookingController.js` | Booking API |
| `pages/Events.jsx`, `MyBookings.jsx`, `Dashboard.jsx` | Customer screens |
| `components/BookingCard.jsx` | One booking with status and position |

How overbooking is prevented:
1. Requests for the same slot wait in a line (`withResourceLock`).
2. A lock saved in MongoDB (`findOneAndUpdate`) also covers a second server copy.
3. Seats are counted from real bookings, then the request is confirmed or waitlisted.
4. `$inc: { nextSequence: 1 }` gives each request its number in the order.
5. A unique index stops the same person booking twice.
6. After a cancellation, `reconcile` confirms waiting people in sequence order.

**Test:** book "Stand-up Comedy Evening" (3 seats) with four accounts. The fourth is `#1` on the waiting list. Cancel one confirmed booking: the fourth becomes confirmed.

## Phase 7: Admin
| File | Purpose |
| --- | --- |
| `controllers/adminController.js` | Statistics and contact messages |
| `components/AdminNav.jsx` | Admin tabs |
| `pages/AdminDashboard.jsx` | Totals and charts |
| `pages/ManageServices.jsx` | Services and schedules |
| `pages/ManageEvents.jsx` | Events and ticket quantities |
| `pages/ManageBookings.jsx` | All bookings and waiting list |
| `models/ContactMessage.js` | Messages from the contact page |

**Test:** log in as admin, add a service, press **Schedule**, add a slot, then book it as a customer.

## Phase 8: Testing and errors
`backend/tests/api.test.js` checks permissions, 12 people racing for 5 seats, duplicates, promotion order, capacity changes and admin APIs. Run `npm test`.

## Phase 9: Final UI and deployment
`npm run build` creates `frontend/dist`; the Express server then serves the site itself. See "Put it online" in `README.md`.
