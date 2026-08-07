# Eventora - Next-Gen AI-Powered Event Management Platform

Eventora is a cutting-edge, full-stack MERN application that revolutionizes event hosting and ticketing by integrating Generative AI (Google Gemini), real-time WebSockets, and seamless payment gateways. It provides a highly interactive ecosystem where hosts can create, manage, and monetize events, while attendees can discover events, book tickets, and chat with AI-powered host assistants.

## ✨ Key Features

### 🤖 Generative AI Integration (Powered by Gemini)
- **AI Event Copilot:** Automatically generates engaging event titles, descriptions, and agendas based on simple prompts.
- **AI Knowledge Builder:** Hosts can define rules and details for their event in a structured dashboard.
- **Autonomous Auto-Reply Engine:** Uses the host's Knowledge Builder settings to instantly answer attendee questions in real-time chat, bypassing the need for the host to be online. (Safely falls back to manual reply if the AI doesn't know the answer).
- **AI Marketing Generator:** Instantly generates promotional tweets and marketing materials for events.
- **Global AI Chatbot:** A platform-wide assistant to help users navigate Eventora.

### 💬 Real-Time Communication
- **Live Messaging System:** Built from the ground up with **Socket.io**. Attendees can chat directly with hosts (or the AI assistant) in real-time.
- **Live Notifications:** Get instant alerts for new bookings, unread messages, or questions the AI couldn't answer.

### 🎟️ Smart Booking & Ticketing
- **Cashfree Payments Integration:** Seamless, native checkout experience for paid events via Cashfree.
- **Dynamic Capacity Management:** Real-time seat locking and availability tracking prevents overbooking.
- **QR Code Ticketing:** Generates scannable tickets upon successful booking.

### 📊 Comprehensive Dashboards
- **Host Dashboard:** Track live metrics, total confirmed clients, pending revenue, and withdraw funds securely.
- **Attendee Dashboard:** View upcoming/past events, download tickets, and access live event chats.

### 🔒 Security & Authentication
- **Secure JWT Auth:** Stateless, encrypted authentication with bcrypt password hashing.
- **Role-Based Access:** Distinct features and UI flows for regular attendees vs. event hosts.

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- MongoDB Database (Local or Atlas)
- Cashfree Sandbox Account (For payment testing)
- Google Gemini API Key
- Cloudinary Account (For image uploads)

### 1. Environment Variables Configuration
Create a `.env` file inside the `server/` directory and fill in the required keys (you can copy the structure from `.env.example`):

```env
# Server
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Database
MONGO_URI=your_mongodb_connection_string

# Authentication
JWT_SECRET=supersecretjwtkey_eventora

# Email Service
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password

# AI (Google Gemini)
GEMINI_API_KEY=your_gemini_api_key

# Media (Cloudinary)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Payments (Cashfree)
CASHFREE_APP_ID=your_cashfree_app_id
CASHFREE_SECRET_KEY=your_cashfree_secret_key
CASHFREE_ENVIRONMENT=sandbox
```
*(Note: For `EMAIL_PASS`, generate an "App Password" from your Google Account settings.)*

### 2. Install Dependencies
Open two separate terminal windows for the backend and frontend.

**Backend Terminal:**
```bash
cd server
npm install
```

**Frontend Terminal:**
```bash
cd client
npm install
```

### 3. Run the Application
Start the development servers.

**Run Backend:**
```bash
cd server
npm run dev
# Server will run on http://localhost:5000
```

**Run Frontend:**
```bash
cd client
npm run dev
# Client will run on http://localhost:5173
```

---

## 🛠️ Tech Stack
- **Frontend:** React.js, Tailwind CSS, React Router, Context API, Lucide Icons.
- **Backend:** Node.js, Express.js.
- **Database:** MongoDB, Mongoose.
- **Real-Time:** Socket.io.
- **Integrations:** Google Gemini API, Cashfree Payments, Cloudinary.
