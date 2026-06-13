const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'database.json');

// Default Seed Data
const DEFAULT_DATA = {
  users: [
    { id: 1, full_name: "Admin ERS", phone: "+25263123456", email: "admin@ers.com", password: "password123", role: "Administrator", status: "Active" },
    { id: 2, full_name: "Ayuob Adan Abdi", phone: "+25263222222", email: "citizen@ers.com", password: "password123", role: "Citizen", status: "Active" },
    { id: 3, full_name: "Dispatcher 01", phone: "+25263333333", email: "dispatcher@ers.com", password: "password123", role: "Dispatcher", status: "Active" },
    { id: 4, full_name: "Ambulance Crew A", phone: "+25263444444", email: "ambulance@ers.com", password: "password123", role: "Ambulance Staff", status: "Active" },
    { id: 5, full_name: "Officer Ahmed", phone: "+25263555555", email: "police@ers.com", password: "password123", role: "Police Officer", status: "Active" },
    { id: 6, full_name: "Fire Chief Warsame", phone: "+25263666666", email: "fire@ers.com", password: "password123", role: "Fire Brigade Officer", status: "Active" },
    { id: 7, full_name: "Dr. Fadumo Mohamed", phone: "+25263777777", email: "hospital@ers.com", password: "password123", role: "Hospital Staff", status: "Active" }
  ],
  emergency_requests: [
    {
      id: "REQ-2026-001",
      user_id: 2,
      emergency_type: "Road Accident",
      description: "Shil baabuur oo xooggan ayaa ka dhacay agagaarka Edna Adan Hospital. Waxaa ku dhaawacantay labo qof.",
      latitude: 9.5592,
      longitude: 44.0795,
      status: "Completed",
      priority: "Critical",
      assigned_unit_type: "ambulance",
      assigned_unit_id: 1,
      created_at: new Date(Date.now() - 3600000 * 2).toISOString()
    },
    {
      id: "REQ-2026-002",
      user_id: 2,
      emergency_type: "Fire Emergency",
      description: "Dab ayaa ka kacay guri ku yaal agagaarka Shacabka.",
      latitude: 9.5540,
      longitude: 44.0560,
      status: "Pending",
      priority: "High",
      assigned_unit_type: null,
      assigned_unit_id: null,
      created_at: new Date().toISOString()
    }
  ],
  ambulances: [
    { id: 1, vehicle_number: "AMB-01-ERS", driver_name: "Saeed Ali", status: "Available", latitude: 9.5615, longitude: 44.0645 },
    { id: 2, vehicle_number: "AMB-02-ERS", driver_name: "Nasra Omer", status: "Available", latitude: 9.5665, longitude: 44.0755 }
  ],
  hospitals: [
    { id: 1, hospital_name: "Hargeisa Group Hospital", location: "Central Hargeisa", beds_available: 15, icu_beds: 3, doctors_available: 4, blood_bags_available: 22, latitude: 9.5615, longitude: 44.0645 },
    { id: 2, hospital_name: "Edna Adan University Hospital", location: "Edna Road", beds_available: 8, icu_beds: 1, doctors_available: 2, blood_bags_available: 12, latitude: 9.5585, longitude: 44.0810 },
    { id: 3, hospital_name: "Gargaar Hospital", location: "Airport Road", beds_available: 20, icu_beds: 5, doctors_available: 6, blood_bags_available: 30, latitude: 9.5665, longitude: 44.0755 }
  ],
  police_units: [
    { id: 1, station_name: "Central Police Station", officers: 5, vehicle_number: "POL-01-ERS", status: "Available", latitude: 9.5630, longitude: 44.0610 },
    { id: 2, station_name: "Koodbuur Police Station", officers: 3, vehicle_number: "POL-02-ERS", status: "Available", latitude: 9.5720, longitude: 44.0530 }
  ],
  fire_units: [
    { id: 1, station_name: "Central Fire Station", vehicles: 2, vehicle_number: "FIRE-01-ERS", status: "Available", latitude: 9.5600, longitude: 44.0700 },
    { id: 2, station_name: "Shacab Fire Station", vehicles: 1, vehicle_number: "FIRE-02-ERS", status: "Available", latitude: 9.5550, longitude: 44.0550 }
  ],
  notifications: [
    { id: 1, user_id: 2, message: "Welcome to Emergency Response System (ERS)", type: "System", created_at: new Date().toISOString() }
  ]
};

function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      writeDb(DEFAULT_DATA);
      return DEFAULT_DATA;
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file, using fallback:", err);
    return DEFAULT_DATA;
  }
}

function writeDb(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error("Error writing database file:", err);
  }
}

function initDb() {
  readDb();
}

module.exports = {
  readDb,
  writeDb,
  initDb
};
