# 🅿️ ParkEase – Parking Slot Management System

ParkEase is a beginner-friendly REST API for managing parking slots. You can create slots, book and release them, and always see whether a slot is **Available** or **Booked**. The project is built with Node.js, Express and MongoDB, and ships with Docker, Docker Compose, a Postman collection and a Jenkins CI/CD pipeline.

---

## 1. Objectives

- Build a complete CRUD REST API with real business rules (no double booking, no deleting booked slots).
- Store data permanently in MongoDB using Mongoose.
- Test every endpoint with Postman.
- Package the app with Docker and run it with one command using Docker Compose.
- Automate build and deployment with Jenkins and GitHub.

## 2. Technology Stack

| Purpose | Tool |
|---|---|
| Backend | Node.js (v18 or newer) |
| Framework | Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| API testing | Postman |
| Containers | Docker, Docker Compose |
| CI/CD | Jenkins |
| Version control | Git and GitHub |

## 3. Features

1. Create a parking slot
2. View all parking slots (optional filters by status and vehicle type)
3. View a slot by ID
4. Update slot information
5. Delete a slot
6. Book an available slot
7. Release a booked slot
8. Show whether each slot is Available or Booked

**Validation and rules**

- `slotNumber` is required and must be unique (stored in upper case, so `a1` and `A1` are the same slot) → `409 Conflict` on duplicates.
- `vehicleType` must be `Car`, `Bike` or `Any`.
- A booked slot cannot be booked again → `409 Conflict`. Booking is done with an atomic database update, so two simultaneous requests cannot both succeed.
- A booked slot cannot be deleted → `409 Conflict`.
- Invalid IDs → `400`, unknown IDs → `404`, bad input → `400`, server errors → `500`.

**Slot fields:** Slot ID (`_id`), `slotNumber`, `vehicleType`, `status`, `bookedBy`, `vehicleNumber`, `bookingTime`, plus `createdAt` / `updatedAt`.

## 4. Folder Structure

```
ParkEase/
├── src/
│   ├── models/
│   │   └── ParkingSlot.js
│   ├── routes/
│   │   └── parkingRoutes.js
│   ├── controllers/
│   │   └── parkingController.js
│   └── config/
│       └── db.js
├── postman/
│   └── ParkEase.postman_collection.json
├── .env.example
├── .gitignore
├── .dockerignore
├── package.json
├── server.js
├── Dockerfile
├── docker-compose.yml
├── Jenkinsfile
└── README.md
```

## 5. Prerequisites (Windows 11)

Install these once:

| Tool | Download | Check with |
|---|---|---|
| Node.js LTS | https://nodejs.org | `node -v` |
| Git | https://git-scm.com/download/win | `git --version` |
| Docker Desktop (WSL 2 backend) | https://www.docker.com/products/docker-desktop | `docker --version` and `docker compose version` |
| Postman | https://www.postman.com/downloads | – |
| MongoDB Community (only for Option B below) | https://www.mongodb.com/try/download/community | `mongod --version` |
| Java 17 + Jenkins (only for CI/CD) | https://www.jenkins.io/download | – |

Open **PowerShell** or **Command Prompt** for all commands below.

---

## 6. Running the Project

### Option A – Docker Compose (recommended, easiest)

Start Docker Desktop and wait until it says "Engine running". Then, inside the `ParkEase` folder:

```powershell
docker compose up --build -d
```

Check that both containers are running:

```powershell
docker compose ps
```

Open http://localhost:5000 in your browser. You should see:

```json
{ "success": true, "message": "ParkEase API is running", "version": "1.0.0" }
```

Useful commands:

```powershell
docker compose logs -f app     # watch the API logs
docker compose down            # stop containers (data is kept)
docker compose down -v         # stop AND delete the database volume
```

MongoDB data lives in the Docker volume `mongo_data`, so it survives restarts.

### Option B – Run directly with Node.js

1. Make sure MongoDB is running on your laptop (the MongoDB Windows service starts automatically after installation; check in *Services* for "MongoDB Server").
2. Create your environment file:
   ```powershell
   copy .env.example .env
   ```
3. Install dependencies and start the server:
   ```powershell
   npm install
   npm start
   ```
   For auto-restart while coding use `npm run dev`.
4. Open http://localhost:5000.

Tip: you can also run only MongoDB in Docker (`docker compose up -d mongo`) and run the API with `npm start`. The default `.env.example` value `mongodb://127.0.0.1:27017/parkease` works for that.

## 7. MongoDB Configuration

- Database name: **`parkease`** (created automatically on first write).
- Collection: **`parkingslots`** (created by Mongoose from the `ParkingSlot` model).
- Connection string is read from the `MONGO_URI` environment variable:
  - Local: `mongodb://127.0.0.1:27017/parkease`
  - Docker Compose: `mongodb://mongo:27017/parkease` (set automatically; `mongo` is the service name)
- To look at the data, open **MongoDB Compass** and connect to `mongodb://localhost:27017` (works for both local MongoDB and the Docker container, which publishes port 27017). If you run both at the same time, port 27017 will clash: stop one of them.

## 8. API Documentation

Base URL: `http://localhost:5000`

| Method | Endpoint | Function | Success code |
|---|---|---|---|
| GET | `/` | API health check | 200 |
| POST | `/api/parking/slots` | Create slot | 201 |
| GET | `/api/parking/slots` | Get all slots (`?status=Available`, `?vehicleType=Car`) | 200 |
| GET | `/api/parking/slots/:id` | Get slot by ID | 200 |
| PUT | `/api/parking/slots/:id` | Update slot | 200 |
| DELETE | `/api/parking/slots/:id` | Delete slot | 200 |
| POST | `/api/parking/slots/:id/book` | Book slot | 200 |
| POST | `/api/parking/slots/:id/release` | Release slot | 200 |

### Create slot – `POST /api/parking/slots`

```json
{ "slotNumber": "A1", "vehicleType": "Car" }
```
`vehicleType` is optional (default `Any`). Errors: `400` invalid input, `409` duplicate slot number.

### Update slot – `PUT /api/parking/slots/:id`

```json
{ "slotNumber": "A2", "vehicleType": "Bike" }
```
Send one or both fields. Booking details cannot be changed here; use book/release. Vehicle type of a booked slot cannot be changed (`409`).

### Book slot – `POST /api/parking/slots/:id/book`

```json
{ "bookedBy": "Rahul Sharma", "vehicleNumber": "KA09AB1234", "vehicleType": "Car" }
```
`bookedBy` and `vehicleNumber` are required (4–15 letters, digits, spaces or hyphens). `vehicleType` (Car/Bike) is optional but must match the slot if the slot is not `Any`. Errors: `400` invalid input, `404` not found, `409` already booked.

### Release slot – `POST /api/parking/slots/:id/release`

No body needed. Errors: `404` not found, `409` slot is not booked.

### Delete slot – `DELETE /api/parking/slots/:id`

Errors: `404` not found, `409` slot is booked.

### Sample response

```json
{
  "success": true,
  "message": "Parking slot booked",
  "data": {
    "_id": "665f1c2e9a1b2c3d4e5f6a7b",
    "slotNumber": "A1",
    "vehicleType": "Car",
    "status": "Booked",
    "bookedBy": "Rahul Sharma",
    "vehicleNumber": "KA09AB1234",
    "bookingTime": "2026-12-18T10:30:00.000Z"
  }
}
```

## 9. Testing with Postman

1. Start the API (Option A or B above).
2. Open Postman → **Import** → choose `postman/ParkEase.postman_collection.json`.
3. Open the **ParkEase API** collection. It has these variables (Collection → Variables tab):
   - `baseUrl` = `http://localhost:5000`
   - `slotId` – filled in automatically by request 2
   - `slotNumber` – generated automatically before request 2
4. Run the requests **in order** (1 → 10), or click **Run collection** to run all of them at once. Every request has tests; you should see them all pass (green).
5. The order demonstrates the full life cycle: create → list → get → update → book → double-booking blocked → delete-while-booked blocked → release → delete.

## 10. Docker Details

- `Dockerfile`: Node 20 Alpine image, installs production dependencies, runs `node server.js`.
- `docker-compose.yml`: two services, `mongo` (MongoDB 7 with a health check and the `mongo_data` volume) and `app` (the API on port 5000). The API only starts after MongoDB is healthy.
- Start: `docker compose up --build -d`  •  Stop: `docker compose down`.

## 11. GitHub Integration

### Create the repository and push the code

1. Go to https://github.com → **New repository** → name it `ParkEase` → leave it empty (no README) → **Create repository**.
2. In PowerShell inside the project folder:
   ```powershell
   git init
   git add .
   git commit -m "Initial commit: ParkEase project"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ParkEase.git
   git push -u origin main
   ```
   When asked to sign in, use the browser login (Git Credential Manager) or a Personal Access Token as the password.
3. Later changes: `git add .` → `git commit -m "message"` → `git push`.

`.gitignore` already keeps `node_modules` and your `.env` file out of GitHub.

## 12. Jenkins Configuration (Windows 11)

### 12.1 Install and prepare Jenkins

1. Install Java 17 and the Jenkins Windows installer (`.msi`) from https://www.jenkins.io/download. Open http://localhost:8080 and finish the setup (unlock with the initial admin password, install suggested plugins, create an admin user).
2. Jenkins must be able to run `node`, `npm`, `git` and `docker` on the same machine. Install Node.js, Git and Docker Desktop on the laptop (Section 5).
3. **Important – Docker access:** the Jenkins Windows service runs as *Local System* by default, which usually cannot use Docker Desktop. Fix it once:
   - Press `Win + R` → `services.msc` → right-click **Jenkins** → **Properties** → **Log On** → choose **This account** and enter your own Windows username and password → **OK** → restart the Jenkins service.
   - Make sure Docker Desktop is running before you start a build.
4. After installing Node.js/Git, restart the Jenkins service so it sees the updated PATH.
5. In Jenkins go to **Manage Jenkins → Plugins → Installed** and confirm these exist: *Git*, *GitHub*, *Pipeline*. (They are part of the suggested plugins.)

### 12.2 Create the pipeline job

1. **Dashboard → New Item** → name `ParkEase-Pipeline` → select **Pipeline** → OK.
2. Under **Build Triggers** tick **GitHub hook trigger for GITScm polling** (and optionally **Poll SCM** with `H/5 * * * *`).
3. Under **Pipeline**:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: `https://github.com/<your-username>/ParkEase.git`
   - Credentials: none for a public repo; for a private repo add *Username with password* credentials (GitHub username + Personal Access Token).
   - Branch Specifier: `*/main`
   - Script Path: `Jenkinsfile`
4. **Save**, then click **Build Now**.

### 12.3 What the pipeline does

| Stage | Action |
|---|---|
| Checkout | Pulls the code from GitHub |
| Install Dependencies | `npm install` |
| Syntax Check | `node --check server.js` |
| Build Docker Image | `docker build` (tagged with the build number and `latest`) |
| Deploy with Docker Compose | `docker compose down` then `docker compose up --build -d` |
| Post | Prints **BUILD SUCCESS** or **BUILD FAILED** with the build number |

All commands use `bat`, so they work on Windows agents. After a green build, http://localhost:5000 shows the API.

### 12.4 Automatic builds after every push

Pick one:

**Option 1 – Poll SCM (works on any laptop, no setup).** The `Jenkinsfile` and the job setting above make Jenkins check GitHub every ~5 minutes and build when there is a new commit.

**Option 2 – GitHub webhook (instant builds).** GitHub must be able to reach your Jenkins, and `localhost` is not reachable from the internet. Use a tunnel such as ngrok:
1. Run `ngrok http 8080` and copy the HTTPS URL it shows.
2. In GitHub: repository → **Settings → Webhooks → Add webhook**.
   - Payload URL: `https://<your-ngrok-url>/github-webhook/` (keep the trailing slash)
   - Content type: `application/json`
   - Event: **Just the push event** → **Add webhook**.
3. Push a commit; Jenkins should start a build within seconds.

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| `docker compose` cannot connect to the Docker daemon | Start Docker Desktop and wait until the engine is running. |
| Port 5000 or 27017 already in use | Stop the other program, or change the left side of the port mapping in `docker-compose.yml` (e.g. `"5001:5000"`). |
| `MongoDB connection failed` when using `npm start` | Start MongoDB (Windows service "MongoDB Server") or run `docker compose up -d mongo`. |
| Jenkins: `'docker' is not recognized` or permission errors | Make sure Docker Desktop runs and the Jenkins service logs on with your own Windows account (Section 12.1). Restart Jenkins after installing tools. |
| Jenkins: `'npm' is not recognized` | Install Node.js on the Jenkins machine and restart the Jenkins service. |
| Postman requests return `404` for `{{slotId}}` | Run request 2 (Create Parking Slot) first so `slotId` is filled in. |
| Start fresh with an empty database | `docker compose down -v` then `docker compose up --build -d`. |

---

Made for learning and demonstration. No authentication or payments are included on purpose, to keep the project simple.
