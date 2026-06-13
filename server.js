const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Database
db.initDb();

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper to generate auto incident number
function generateIncidentNumber() {
  const dbData = db.readDb();
  const count = dbData.emergency_requests.length + 1;
  const year = new Date().getFullYear();
  return `REQ-${year}-${String(count).padStart(3, '0')}`;
}

// --- API ENDPOINTS ---

// Auth Endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const data = db.readDb();
  const user = data.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (user) {
    res.json({ success: true, user: { id: user.id, full_name: user.full_name, role: user.role, email: user.email } });
  } else {
    res.status(401).json({ success: false, message: "Invalid email or password." });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { full_name, phone, email, password, role } = req.body;
  const data = db.readDb();
  if (data.users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ success: false, message: "Email already exists." });
  }
  const newUser = {
    id: data.users.length + 1,
    full_name,
    phone,
    email,
    password,
    role: role || 'Citizen',
    status: 'Active'
  };
  data.users.push(newUser);
  db.writeDb(data);
  res.json({ success: true, user: { id: newUser.id, full_name: newUser.full_name, role: newUser.role, email: newUser.email } });
});

// Requests Endpoints
app.get('/api/requests', (req, res) => {
  const data = db.readDb();
  res.json(data.emergency_requests);
});

app.post('/api/requests', (req, res) => {
  const { user_id, emergency_type, description, latitude, longitude, priority } = req.body;
  const data = db.readDb();
  
  const newRequest = {
    id: generateIncidentNumber(),
    user_id: user_id || 2,
    emergency_type,
    description: description || "No additional description provided.",
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    status: 'Pending',
    priority: priority || 'Medium',
    assigned_unit_type: null,
    assigned_unit_id: null,
    created_at: new Date().toISOString()
  };

  data.emergency_requests.push(newRequest);

  // Add a notification for dispatcher
  const newNotif = {
    id: data.notifications.length + 1,
    user_id: 3, // Dispatcher
    message: `New ${newRequest.emergency_type} (${newRequest.priority}) reported at coordinates: ${newRequest.latitude.toFixed(4)}, ${newRequest.longitude.toFixed(4)}`,
    type: 'Emergency',
    created_at: new Date().toISOString()
  };
  data.notifications.push(newNotif);

  db.writeDb(data);
  res.status(201).json(newRequest);
});

app.put('/api/requests/:id', (req, res) => {
  const { id } = req.params;
  const { status, priority, assigned_unit_type, assigned_unit_id } = req.body;
  const data = db.readDb();
  
  const reqIndex = data.emergency_requests.findIndex(r => r.id === id);
  if (reqIndex === -1) {
    return res.status(404).json({ message: "Emergency request not found." });
  }

  const request = data.emergency_requests[reqIndex];
  
  if (status !== undefined) request.status = status;
  if (priority !== undefined) request.priority = priority;
  
  if (assigned_unit_type !== undefined) {
    request.assigned_unit_type = assigned_unit_type;
    request.assigned_unit_id = assigned_unit_id;

    // Update the unit's status
    if (assigned_unit_type && assigned_unit_id) {
      let unitCollection = '';
      if (assigned_unit_type === 'ambulance') unitCollection = 'ambulances';
      else if (assigned_unit_type === 'police') unitCollection = 'police_units';
      else if (assigned_unit_type === 'fire') unitCollection = 'fire_units';

      if (unitCollection) {
        const unit = data[unitCollection].find(u => u.id === parseInt(assigned_unit_id));
        if (unit) {
          unit.status = "Assigned";
        }
      }
    }
  }

  // Create notifications depending on status updates
  const newNotif = {
    id: data.notifications.length + 1,
    user_id: request.user_id,
    message: `Incident ${request.id} has been updated to status: ${request.status}`,
    type: 'Update',
    created_at: new Date().toISOString()
  };
  data.notifications.push(newNotif);

  db.writeDb(data);
  res.json(request);
});

// Units Endpoints
app.get('/api/units', (req, res) => {
  const data = db.readDb();
  res.json({
    ambulances: data.ambulances,
    police: data.police_units,
    fire: data.fire_units
  });
});

app.put('/api/units/:type/:id', (req, res) => {
  const { type, id } = req.params;
  const { status, latitude, longitude } = req.body;
  const data = db.readDb();
  
  let unitCollection = '';
  if (type === 'ambulance') unitCollection = 'ambulances';
  else if (type === 'police') unitCollection = 'police_units';
  else if (type === 'fire') unitCollection = 'fire_units';

  if (!unitCollection) {
    return res.status(400).json({ message: "Invalid unit type." });
  }

  const unit = data[unitCollection].find(u => u.id === parseInt(id));
  if (!unit) {
    return res.status(404).json({ message: "Unit not found." });
  }

  if (status !== undefined) unit.status = status;
  if (latitude !== undefined) unit.latitude = parseFloat(latitude);
  if (longitude !== undefined) unit.longitude = parseFloat(longitude);

  // If responder status becomes Available, release any active emergency requests assigned to them
  if (status === 'Available') {
    const activeReq = data.emergency_requests.find(r => r.assigned_unit_type === type && r.assigned_unit_id === parseInt(id) && r.status !== 'Completed');
    if (activeReq) {
      activeReq.status = 'Completed';
    }
  }

  db.writeDb(data);
  res.json({ success: true, unit });
});

// Hospitals Endpoints
app.get('/api/hospitals', (req, res) => {
  const data = db.readDb();
  res.json(data.hospitals);
});

app.put('/api/hospitals/:id', (req, res) => {
  const { id } = req.params;
  const { beds_available, icu_beds, doctors_available, blood_bags_available } = req.body;
  const data = db.readDb();

  const hospital = data.hospitals.find(h => h.id === parseInt(id));
  if (!hospital) {
    return res.status(404).json({ message: "Hospital not found." });
  }

  if (beds_available !== undefined) hospital.beds_available = parseInt(beds_available);
  if (icu_beds !== undefined) hospital.icu_beds = parseInt(icu_beds);
  if (doctors_available !== undefined) hospital.doctors_available = parseInt(doctors_available);
  if (blood_bags_available !== undefined) hospital.blood_bags_available = parseInt(blood_bags_available);

  db.writeDb(data);
  res.json(hospital);
});

// Notifications Endpoints
app.get('/api/notifications', (req, res) => {
  const data = db.readDb();
  res.json(data.notifications);
});

// AI Classification Endpoint
app.post('/api/ai/classify', (req, res) => {
  const { media_type, content } = req.body; // mock values
  // Return simulated AI result
  const classifications = [
    { label: "Fire Emergency", category: "Fire Emergency", confidence: 0.94, description: "Flame and heavy smoke detected." },
    { label: "Road Accident", category: "Road Accident", confidence: 0.91, description: "Vehicle impact detected." },
    { label: "Medical Emergency", category: "Medical Emergency", confidence: 0.88, description: "Health distress signs recognized." },
    { label: "Security Emergency", category: "Security Emergency", confidence: 0.85, description: "Physical conflict or weapon detected." }
  ];

  // Pick random or match based on mock indicators
  let selected = classifications[0];
  if (content) {
    const lower = content.toLowerCase();
    if (lower.includes('shil') || lower.includes('car') || lower.includes('accident')) {
      selected = classifications[1];
    } else if (lower.includes('xanuun') || lower.includes('hospital') || lower.includes('dhacday')) {
      selected = classifications[2];
    } else if (lower.includes('dagaal') || lower.includes('tuug') || lower.includes('dambiyeed')) {
      selected = classifications[3];
    } else if (lower.includes('dab') || lower.includes('fire') || lower.includes('qiiq')) {
      selected = classifications[0];
    }
  } else {
    selected = classifications[Math.floor(Math.random() * classifications.length)];
  }

  res.json({
    success: true,
    result: selected,
    timestamp: new Date().toISOString()
  });
});

// Catch-all to serve index.html for UI client routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`ERS server running on http://localhost:${PORT}`);
});
