// ERS Citizen Portal Module
const Citizen = {
  currentLat: 9.5624,
  currentLng: 44.0677,
  gpsWatchId: null,
  activeRequestId: null,
  attachedFiles: [],

  init() {
    this.detectLocation();
    this.setupEventListeners();
    this.renderActiveRequestTracker();
  },

  detectLocation() {
    const coordsSpan = document.getElementById('citizen-coords');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // If the user's actual coordinates are in Hargeisa range, use them.
          // Otherwise, overlay/force a mock Hargeisa location so the demo maps align correctly.
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          // Check if coordinates are in Somaliland bounding box, if not, mock a coordinate near Hargeisa Group Hospital
          if (lat > 8.0 && lat < 12.5 && lng > 42.0 && lng < 49.0) {
            this.currentLat = lat;
            this.currentLng = lng;
          } else {
            // Apply slight random offset to central Hargeisa coordinates to simulate user position
            this.currentLat = 9.5624 + (Math.random() - 0.5) * 0.008;
            this.currentLng = 44.0677 + (Math.random() - 0.5) * 0.008;
          }
          
          coordsSpan.textContent = `Hargeisa Coordinates: ${this.currentLat.toFixed(6)}, ${this.currentLng.toFixed(6)}`;
        },
        (error) => {
          console.warn("Geolocation permission denied, using mock Hargeisa coordinates.");
          this.currentLat = 9.5624 + (Math.random() - 0.5) * 0.008;
          this.currentLng = 44.0677 + (Math.random() - 0.5) * 0.008;
          coordsSpan.textContent = `Hargeisa Coordinates (MOCK): ${this.currentLat.toFixed(6)}, ${this.currentLng.toFixed(6)}`;
        }
      );
    } else {
      coordsSpan.textContent = "Geolocation not supported, using central Hargeisa (Mock).";
    }
  },

  setupEventListeners() {
    // SOS Button
    const sosBtn = document.getElementById('sos-btn');
    if (sosBtn) {
      sosBtn.addEventListener('click', () => this.triggerSOS());
    }

    // Submit request button
    const submitBtn = document.getElementById('submit-emergency-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => this.submitRequest());
    }

    // Media upload buttons (mock)
    document.getElementById('upload-photo-btn').addEventListener('click', () => this.addMockMedia('photo'));
    document.getElementById('upload-video-btn').addEventListener('click', () => this.addMockMedia('video'));
    document.getElementById('upload-voice-btn').addEventListener('click', () => this.addMockMedia('voice'));

    // AI Classification trigger
    document.getElementById('ai-classify-btn').addEventListener('click', () => this.runAIClassification());
  },

  addMockMedia(type) {
    let fileName = '';
    let icon = '';
    if (type === 'photo') {
      fileName = `evidence_photo_${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}.jpg`;
      icon = 'fa-camera';
    } else if (type === 'video') {
      fileName = `incident_video_${String(Math.floor(Math.random() * 100)).padStart(2, '0')}.mp4`;
      icon = 'fa-video';
    } else {
      fileName = `voice_memo_${String(Math.floor(Math.random() * 50)).padStart(2, '0')}.wav`;
      icon = 'fa-microphone';
    }

    if (this.attachedFiles.includes(fileName)) return;

    this.attachedFiles.push(fileName);
    
    const container = document.getElementById('files-preview');
    const item = document.createElement('div');
    item.className = 'preview-item';
    item.id = `media-${fileName.replace(/\./g, '_')}`;
    item.innerHTML = `
      <div><i class="fa-solid ${icon}"></i> <span>${fileName}</span></div>
      <span class="remove-file" onclick="Citizen.removeMedia('${fileName}')"><i class="fa-solid fa-xmark"></i></span>
    `;
    container.appendChild(item);
    App.showToast(`Success`, `Attached evidence: ${fileName}`, 'success');
  },

  removeMedia(fileName) {
    this.attachedFiles = this.attachedFiles.filter(f => f !== fileName);
    const element = document.getElementById(`media-${fileName.replace(/\./g, '_')}`);
    if (element) element.remove();
  },

  async runAIClassification() {
    const descText = document.getElementById('citizen-description').value;
    const select = document.getElementById('citizen-emergency-type');

    App.showToast("AI Processing", "Analyzing report description & attachments...", "info");

    try {
      const response = await API.classifyAI('text', descText || select.value);
      if (response && response.success) {
        select.value = response.result.category;
        
        // Populate Description if empty
        const descField = document.getElementById('citizen-description');
        if (!descField.value) {
          descField.value = `[AI Pre-Classified as ${response.result.label}] ${response.result.description}`;
        }
        
        App.showToast("AI Classification", `Category matched: ${response.result.category} (${(response.result.confidence * 100).toFixed(0)}% confidence)`, "success");
      }
    } catch (err) {
      App.showToast("AI Error", "Failed to communicate with AI Classification agent.", "danger");
    }
  },

  async triggerSOS() {
    const sosLabel = document.getElementById('sos-status-label');
    const select = document.getElementById('citizen-emergency-type');
    
    sosLabel.textContent = "BROADCASTING SOS...";
    App.showToast("CRITICAL SOS", "Broadcasting location coordinates to ERS command center!", "danger");

    const payload = {
      user_id: App.currentUser ? App.currentUser.id : 2,
      emergency_type: select.value || "Medical Emergency",
      description: "CRITICAL: Urgent SOS button triggered from mobile device. Immediate response required.",
      latitude: this.currentLat,
      longitude: this.currentLng,
      priority: "Critical"
    };

    try {
      const request = await API.createRequest(payload);
      this.activeRequestId = request.id;
      localStorage.setItem('activeRequestId', this.activeRequestId);
      
      sosLabel.textContent = "SOS BROADCAST SENT";
      App.showToast("SOS Delivered", `Incident created with reference: ${request.id}`, "success");
      
      this.renderActiveRequestTracker();
    } catch (err) {
      sosLabel.textContent = "BROADCAST FAILED";
      App.showToast("SOS Failed", "Network failure, could not communicate SOS.", "danger");
    }
  },

  async submitRequest() {
    const select = document.getElementById('citizen-emergency-type');
    const desc = document.getElementById('citizen-description').value;

    const payload = {
      user_id: App.currentUser ? App.currentUser.id : 2,
      emergency_type: select.value,
      description: desc || `Emergency alert reported. Location details attached.`,
      latitude: this.currentLat,
      longitude: this.currentLng,
      priority: this.determinePriority(select.value)
    };

    try {
      const request = await API.createRequest(payload);
      this.activeRequestId = request.id;
      localStorage.setItem('activeRequestId', this.activeRequestId);
      
      // Clear forms
      document.getElementById('citizen-description').value = '';
      this.attachedFiles = [];
      document.getElementById('files-preview').innerHTML = '';

      App.showToast("Report Submitted", `Request ${request.id} sent successfully.`, "success");
      this.renderActiveRequestTracker();
    } catch (err) {
      App.showToast("Error", "Failed to submit request.", "danger");
    }
  },

  determinePriority(type) {
    if (['Road Accident', 'Fire Emergency', 'Building Collapse'].includes(type)) return 'Critical';
    if (['Medical Emergency', 'Security Emergency'].includes(type)) return 'High';
    if (['Flood'].includes(type)) return 'Medium';
    return 'Low';
  },

  async renderActiveRequestTracker() {
    const container = document.getElementById('tracker-body');
    const cachedId = localStorage.getItem('activeRequestId');
    if (cachedId) this.activeRequestId = cachedId;

    if (!this.activeRequestId) {
      container.innerHTML = `
        <div class="no-active-request">
          <i class="fa-solid fa-shield-halved"></i>
          <p>No active emergencies reported. Your reports will be tracked here in real-time.</p>
        </div>
      `;
      return;
    }

    try {
      const requests = await API.getRequests();
      const request = requests.find(r => r.id === this.activeRequestId);
      
      if (!request) {
        this.activeRequestId = null;
        localStorage.removeItem('activeRequestId');
        this.renderActiveRequestTracker();
        return;
      }

      if (request.status === 'Completed') {
        container.innerHTML = `
          <div class="no-active-request" style="color: var(--color-success)">
            <i class="fa-solid fa-circle-check" style="font-size: 3rem; margin-bottom: 1rem;"></i>
            <h4>Incident Resolved Successfully</h4>
            <p class="mt-2">Emergency reference ${request.id} has been resolved by the emergency team.</p>
            <button class="btn btn-secondary btn-sm mt-3" onclick="Citizen.clearActiveTracker()"><i class="fa-solid fa-broom"></i> Clear Tracker</button>
          </div>
        `;
        return;
      }

      // Calculate timeline state
      let stepIndex = 1; // Submitted
      if (request.assigned_unit_type && request.assigned_unit_id) stepIndex = 2; // Assigned
      if (request.status === 'On The Way') stepIndex = 3; // En route
      if (request.status === 'Arrived' || request.status === 'At Hospital') stepIndex = 4; // Arrived

      const steps = [
        { label: "Submitted", icon: "fa-paper-plane" },
        { label: "Assigned", icon: "fa-clipboard-check" },
        { label: "En Route", icon: "fa-truck-fast" },
        { label: "Arrived", icon: "fa-location-dot" }
      ];

      let timelineHtml = '<div class="tracker-timeline">';
      const progressPercent = ((stepIndex - 1) / (steps.length - 1)) * 100;
      timelineHtml += `<div class="timeline-progress" style="width: ${progressPercent}%"></div>`;

      steps.forEach((step, idx) => {
        const stepNum = idx + 1;
        let stepClass = '';
        if (stepNum < stepIndex) stepClass = 'completed';
        else if (stepNum === stepIndex) stepClass = 'active';

        timelineHtml += `
          <div class="timeline-step ${stepClass}">
            <div class="step-node"><i class="fa-solid ${step.icon}"></i></div>
            <div class="step-label">${step.label}</div>
          </div>
        `;
      });
      timelineHtml += '</div>';

      // Fetch unit details if assigned
      let unitDetailsHtml = `
        <div class="no-active-request mt-3" style="padding: 1rem; background: rgba(0,0,0,0.1); border-radius: 8px;">
          <p><i class="fa-solid fa-hourglass-half"></i> Awaiting dispatcher triage assignment...</p>
        </div>
      `;

      if (request.assigned_unit_type && request.assigned_unit_id) {
        const unitsData = await API.getUnits();
        let collection = [];
        if (request.assigned_unit_type === 'ambulance') collection = unitsData.ambulances;
        else if (request.assigned_unit_type === 'police') collection = unitsData.police;
        else if (request.assigned_unit_type === 'fire') collection = unitsData.fire;

        const assignedUnit = collection.find(u => u.id === request.assigned_unit_id);

        if (assignedUnit) {
          // Calculate distance & ETA
          const dist = this.calculateDistance(this.currentLat, this.currentLng, assignedUnit.latitude, assignedUnit.longitude);
          const eta = Math.ceil(dist * 3.5); // Estimate 3.5 mins per km

          unitDetailsHtml = `
            <div class="tracker-info-box">
              <div class="tracker-details-grid">
                <div class="detail-item">
                  <label>Assigned Unit</label>
                  <span>${assignedUnit.vehicle_number}</span>
                </div>
                <div class="detail-item">
                  <label>Driver / Officer</label>
                  <span>${assignedUnit.driver_name || assignedUnit.station_name}</span>
                </div>
                <div class="detail-item">
                  <label>Status</label>
                  <span class="badge badge-warning">${request.status}</span>
                </div>
                <div class="detail-item mt-2">
                  <label>Distance</label>
                  <span>${dist.toFixed(2)} km</span>
                </div>
                <div class="detail-item mt-2">
                  <label>Estimated Arrival</label>
                  <span style="color:var(--color-success)">${eta > 0 ? eta + ' Mins' : 'Arriving now'}</span>
                </div>
                <div class="detail-item mt-2">
                  <label>Priority</label>
                  <span class="badge ${request.priority==='Critical'?'badge-critical':'badge-warning'}">${request.priority}</span>
                </div>
              </div>
            </div>
          `;
        }
      }

      container.innerHTML = `
        <div class="active-tracking-content">
          <div class="flex justify-between align-center border-bottom pb-2">
            <h4>Tracking Reference: <strong>${request.id}</strong></h4>
            <span class="badge badge-critical">${request.emergency_type}</span>
          </div>
          <p class="mt-2 text-secondary" style="font-size:0.85rem"><strong>Description:</strong> ${request.description}</p>
          ${timelineHtml}
          ${unitDetailsHtml}
        </div>
      `;

    } catch (err) {
      console.error(err);
      container.innerHTML = `<p class="text-danger">Failed to fetch tracker updates.</p>`;
    }
  },

  clearActiveTracker() {
    this.activeRequestId = null;
    localStorage.removeItem('activeRequestId');
    this.renderActiveRequestTracker();
    
    // Reset SOS Button label
    const sosLabel = document.getElementById('sos-status-label');
    if (sosLabel) sosLabel.textContent = "Ready to broadcast";
  },

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // radius of Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
};
