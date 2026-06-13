# Emergency Response System (ERS)

The **Emergency Response System (ERS)** is a modern, full-stack digital command center designed to expedite and coordinate responses to critical incidents (Road Accidents, Medical Emergencies, Fires, Security Issues, Floods, and Building Collapses).

This project implements a visually stunning, dark-theme glassmorphism web application prototype that simulates the complete end-to-end workflow between Citizens, Dispatchers, Responders, and Hospitals.

---

## 🌟 Key Features

The system features five interactive portals managed via a role switcher in the header:

### 1. 📱 Citizen Portal
- **Pulsating SOS Button**: Instantly broadcasts coordinates to the control room.
- **Incident Reporter**: Select emergency category, input descriptions, and attach mock multimedia files (photos, videos, voice memos).
- **AI Pre-Classification**: Pre-analyzes reports to determine the appropriate response department.
- **Real-Time Tracker**: Timeline progress (Submitted ➡️ Assigned ➡️ En Route ➡️ Arrived ➡️ Resolved) with distance and ETA calculation.
- **AI First Aid Assistant**: Built-in chatbot providing Somali and English medical guidance (CPR, bleeding control, fire safety).

### 2. 🎧 Dispatcher Control Room
- **Triage Queue**: Displays incoming emergency requests, automatically sorting them by priority levels (Critical, High, Medium, Low).
- **Interactive Leaflet.js Map**: Pinpoints incident locations and shows active responders moving in real time.
- **Direct Dispatch Modals**: Easily assign an emergency request to the nearest available Ambulance, Police, or Fire unit.
- **GIS Risk Heatmap**: Translucent layers indicating historical flood risks, accident hotspots, and security zones in Hargeisa.

### 3. 🚒 Responder Terminal
- **Active Assignment Panel**: Shows detailed incident description, location, and priority.
- **GPS Navigation Simulator**: Click "Set: On the Way" to start an animated coordinate transit that moves the unit's marker along the map route in real time.
- **Status Progression**: Step through dispatches (*Assigned* ➡️ *On the Way* ➡️ *Arrived* ➡️ *Transporting to Hospital* ➡️ *Completed*).
- **Case Reporting**: Fill in response logs and clear the unit for the next dispatch.

### 4. 🏥 Hospital Dashboard
- **Resource Modifiers**: Sliders for updating available beds, ICU spots, on-duty doctors, and blood bag inventory.
- **Emergency Admissions Tracker**: Real-time alerts when ambulances are transporting patients to the hospital.
- **Regional Overview**: A visual card layout tracking resource availability across Hargeisa Group Hospital, Edna Adan University Hospital, and Gargaar Hospital.

### 5. 📊 Analytics & AI Dashboard
- **KPI Metrics**: Displays total incidents, average response times, and resolution rates.
- **Interactive Visualizations (Chart.js)**:
  - Incident Trends (Line Graph)
  - Workload by Department (Doughnut Chart)
  - Response Times by Priority (Bar Graph)
- **AI Classification Sandbox**: Enter reports in Somali or English to simulate how the AI engine classifies the incident category and confidence level.

---

## 🛠️ Technology Stack

* **Backend**: Node.js, Express
* **Frontend**: HTML5, Vanilla CSS3 (Custom Dark Glassmorphic Theme), ES6 Javascript
* **Mapping/GIS**: Leaflet.js (OpenStreetMap)
* **Charts/Reporting**: Chart.js
* **Icons & Fonts**: FontAwesome v6, Google Fonts (Outfit & Inter)
* **Database**: Lightweight file-based JSON Database Engine (`db.js`) supporting transactional CRUD operations.

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### Installation & Run

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Ayoub2046/ERS.git
   cd ERS
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Access the application**:
   Open your browser and navigate to:
   👉 **[http://localhost:3000](http://localhost:3000)**

---

## 📂 Project Structure

```
ERS/
├── public/                 # Frontend Web Assets
│   ├── css/
│   │   └── style.css       # Main Theme Styling
│   ├── js/
│   │   ├── api.js          # Backend API fetch helper
│   │   ├── map.js          # Leaflet.js Map coordinator
│   │   ├── citizen.js      # Citizen Portal actions & chatbot
│   │   ├── dispatcher.js   # Dispatcher panels and assignment modals
│   │   ├── responder.js    # Responder GPS animation simulator
│   │   ├── hospital.js     # Hospital sliders & alerts
│   │   ├── analytics.js    # Chart.js reports
│   │   ├── ai.js           # AI First Aid rules and sandbox
│   │   └── app.js          # Polling syncer & app bootstrapper
│   └── index.html          # Application core shell layout
├── db.js                   # JSON database transactional wrapper
├── database.json           # Active database storage file
├── server.js               # Express API backend server
├── package.json            # Node configuration manifest
├── README.md               # Project documentation
└── Emergency Response System SRS.docx
```

---

## 📝 License
Prepared by **Ayuob Adan Abdi** (CEO, AyoubDesignDev). Version 1.0.0.
