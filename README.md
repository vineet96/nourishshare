# 💚 NourishShare - Gamified Food Donation Platform

NourishShare is a state-of-the-art, gamified web application designed to fight food waste and support communities. It provides a secure, seamless bridge connecting surplus food donors (restaurants, markets, individuals) with recipients (shelters, food pantries, families). 

To incentivize action and build a culture of sharing, the platform features a **real-time Leaderboard** that gamifies donations with profile-boosting points.

---

## 🌟 Key Features

*   **Google Sign-In (Gmail)**: Streamlined, secure single sign-on experience.
*   **Dual Dashboard Views**:
    *   **Donor Dashboard**: Create and publish surplus food listings, manage pickup handovers, view your stats, and watch your rank climb on the Leaderboard.
    *   **Receiver Dashboard**: Search real-time available fresh food nearby, claim items instantly, and complete verified handovers.
*   **Leaderboard Gamification**: Donors earn active points for listed items (+15 pts) and completed handovers (+50 pts) to boost competition and goodwill.
*   **Glassmorphic Design**: A responsive, premium visual theme that supports fluid Dark and Light modes.
*   **Local Simulation Mode**: Built-in developer mock logins enable offline testing without requiring setup of Google Client IDs first.

---

## 🛠 Tech Stack

*   **Frontend**: React (Vite)
*   **Backend**: Node.js + Express.js
*   **Database**: Google Cloud Firestore (Serverless & Native)
*   **Deployment**: Google Cloud Run (Containerized via Docker)
*   **Styling**: Pure Modern CSS with CSS variables, custom animations, and responsive flex grids.

---

## 🚀 Local Development Quickstart

Ensure you have [Node.js (v18+)](https://nodejs.org/) installed.

### 1. Install Dependencies
Run the install command from the project root:
```bash
npm run install:all
```

### 2. Configure Environment
Create a `.env` file in the `backend/` folder:
```env
PORT=8080
NODE_ENV=development
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLOUD_PROJECT=inspiring-folio-460016-u4
```

### 3. Run Locally
Open two terminal windows to run both services:

**Start the Backend API:**
```bash
npm run dev:backend
```

**Start the Frontend Dev Server:**
```bash
npm run dev:frontend
```

Now, browse to [http://localhost:5173](http://localhost:5173). You can use the **"As Donor"** or **"As Recipient"** demo buttons to login instantly with simulated profiles!

---

## ☁️ Google Cloud Run Deployment

This project uses a production-ready, multi-stage `Dockerfile` that packages both frontend and backend into a single lightweight, high-performance container.

Deploy directly using the Google Cloud CLI:
```bash
gcloud run deploy nourishshare \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

---

## 🗄 Firestore Database Schema

The platform maps data under two primary, native Firestore collections:

### 1. `users` Collection
Stores registered profile metadata and donor points:
```json
{
  "uid": "google-user-sub-id",
  "email": "user@gmail.com",
  "displayName": "Jane Doe",
  "photoURL": "https://...",
  "role": "donor",
  "points": 125,
  "createdAt": "2026-07-17T12:00:00.000Z"
}
```

### 2. `donations` Collection
Stores listing statuses and handover details:
```json
{
  "id": "donation-document-id",
  "donorId": "donor-uid",
  "donorName": "Jane Doe",
  "donorPhoto": "https://...",
  "title": "Fresh Baker Pastries",
  "description": "Assorted bagels and muffins. Best before tonight.",
  "quantity": "2 large boxes",
  "pickupAddress": "456 Artisan Way",
  "expiryTime": "2026-07-18T22:00:00.000Z",
  "status": "available", // available | claimed | completed
  "receiverId": "receiver-uid", // populated when claimed
  "receiverName": "Community Shelter", // populated when claimed
  "createdAt": "2026-07-17T13:00:00.000Z"
}
```

---

## 🤝 Contributing

We welcome community pull requests! To get started:
1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

License: [MIT](LICENSE)
