<<<<<<< HEAD
# 🚀 Collaborative Spreadsheet App

A lightweight **real-time collaborative spreadsheet** built with **Next.js, TypeScript, Tailwind CSS, and Firebase**.

This project demonstrates how modern web technologies can be used to build a **Google Sheets–style collaborative editor** with real-time synchronization and multi-user presence.

---

# ✨ Features

### 📊 Spreadsheet Editor

* Excel-like grid interface with **rows and columns**
* **Editable cells** with instant updates
* Clean and responsive UI

### 🧮 Formula Support

Supports basic spreadsheet formulas:

```
=A1+A2
=A1-A2
=A1*A2
=SUM(A1:A5)
```

Invalid formulas are safely handled with `#ERROR`.

### ⚡ Real-Time Collaboration

Multiple users can edit the same spreadsheet simultaneously.

Updates are synchronized instantly using **Firebase Firestore realtime listeners**.

### 👥 Presence Indicator

See who is currently editing the document.

Each collaborator appears with:

* Display name
* Unique color indicator

### 💾 Auto Save Indicator

Shows the save state of the document.

```
Saving...
Saved ✓
```

### 🗂 Document Dashboard

Manage multiple spreadsheets from a dashboard.

Users can:

* View existing sheets
* Create new documents
* Open and edit sheets

### 🔐 Lightweight User Identity

Users can enter a display name which is used for collaboration presence.

---

# 🛠 Tech Stack

| Technology         | Purpose               |
| ------------------ | --------------------- |
| Next.js            | Frontend framework    |
| TypeScript         | Type-safe development |
| Tailwind CSS       | UI styling            |
| Firebase Firestore | Realtime database     |
| Firebase Auth      | User identity         |
| Vercel             | Deployment platform   |

---

# 🧠 Architecture Overview

The application follows a **collaborative document model**:

```
User edits cell
      ↓
Firestore update
      ↓
Realtime listener triggers
      ↓
All connected clients update instantly
```

This ensures **low latency collaboration** between multiple users.

---

# 📁 Project Structure

```
src
 ├ app
 │   ├ dashboard
 │   └ document/[id]
 │
 ├ components
 │   ├ SpreadsheetGrid
 │   ├ Cell
 │   └ PresenceIndicator
 │
 ├ hooks
 │   └ useSpreadsheet
 │
 ├ lib
 │   └ firebase
 │
 └ types
```

---

# ⚙️ Setup Instructions

### 1️⃣ Clone the repository

```
git clone https://github.com/yourusername/spreadsheet-app.git
```

### 2️⃣ Install dependencies

```
npm install
```

### 3️⃣ Configure environment variables

Create a `.env.local` file:

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

### 4️⃣ Run the development server

```
npm run dev
```

Open:

```
http://localhost:3000
```

---

# 🌐 Live Demo

Deployed using **Vercel**

```
https://your-app.vercel.app
```

---

# 🎥 Demo Video

A short demo showing:

* Spreadsheet editing
* Realtime collaboration
* Presence indicator

---

# 📌 Key Highlights

* Real-time collaborative editing
* Lightweight spreadsheet engine
* Modular architecture
* Clean UI and performance optimization

---

# 📄 License

This project was developed as part of a **Frontend Engineering Assignment**.
=======
# Trademarkia-spreadsheet
>>>>>>> afa0f866c8645c56d481c1acfc4615e994b9839d
