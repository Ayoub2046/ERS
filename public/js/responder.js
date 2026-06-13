// ERS Responder Terminal Module
const Responder = {
  selectedType: null,
  selectedId: null,
  activeRequest: null,
  activeUnit: null,
  transitInterval: null,

  init() {
    this.setupEventListeners();
    ERSMap.initResponderMap('responder-map');
  },

  setupEventListeners() {
    const selectUnit = document.getElementById('select-responder-unit');
    if (selectUnit) {
      selectUnit.addEventListener('change', (e) => {
        const value = e.target.value;
        if (!value) {
          this.selectedType = null;
          this.selectedId = null;
          this.activeUnit = null;
          this.activeRequest = null;
          document.getElementById('responder-active-terminal').classList.add('disabled');
          return;
        }

        const parts = value.split('-');
        this.selectedType = parts[0]; // 'ambulance', 'police', 'fire'
        this.selectedId = parseInt(parts[1]);

        document.getElementById('responder-active-terminal').classList.remove('disabled');
        this.loadTerminalData();
      });
    }

    // Status action buttons
    document.getElementById('btn-status-way').addEventListener('click', () => this.updateJobStatus('On The Way'));
    document.getElementById('btn-status-arrived').addEventListener('click', () => this.updateJobStatus('Arrived'));
    document.getElementById('btn-status-hospital').addEventListener('click', () => this.handleHospitalTransport());
    document.getElementById('btn-status-completed').addEventListener('click', () => this.updateJobStatus('Completed'));

    document.getElementById('responder-submit-report').addEventListener('click', () => this.submitFinalReport());
  },

  async loadTerminalData() {
    if (!this.selectedType || !this.selectedId) return;

    try {
      const requests = await API.getRequests();
      const units = await API.getUnits();
      
      // Find current unit
      let collection = [];
      if (this.selectedType === 'ambulance') collection = units.ambulances;
      else if (this.selectedType === 'police') collection = units.police;
      else if (this.selectedType === 'fire') collection = units.fire;

      this.activeUnit = collection.find(u => u.id === this.selectedId);

      // Find active assignment for this unit
      this.activeRequest = requests.find(r => 
        r.assigned_unit_type === this.selectedType && 
        r.assigned_unit_id === this.selectedId && 
        r.status !== 'Completed'
      );

      this.renderActiveAssignment();
      this.renderStatusControls();
      
      // Update map
      ERSMap.updateResponderMap(this.activeRequest, this.activeUnit);

    } catch (err) {
      console.error("Error loading responder terminal data:", err);
    }
  },

  renderActiveAssignment() {
    const container = document.getElementById('responder-assignment-details');
    const badge = document.getElementById('responder-assignment-id');

    if (!this.activeRequest) {
      badge.textContent = "NO ACTIVE JOB";
      badge.className = "badge badge-success";
      container.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-face-smile"></i>
          <p>Standing by. Waiting for dispatches from the Control Room.</p>
        </div>
      `;
      return;
    }

    badge.textContent = this.activeRequest.id;
    badge.className = "badge badge-critical";

    container.innerHTML = `
      <div class="responder-incident-details">
        <div class="detail-row">
          <label>Emergency</label>
          <p class="text-danger font-bold">${this.activeRequest.emergency_type}</p>
        </div>
        <div class="detail-row">
          <label>Priority</label>
          <p><span class="badge ${this.activeRequest.priority === 'Critical' ? 'badge-critical' : 'badge-warning'}">${this.activeRequest.priority}</span></p>
        </div>
        <div class="detail-row">
          <label>Location</label>
          <p>${this.activeRequest.latitude.toFixed(6)}, ${this.activeRequest.longitude.toFixed(6)}</p>
        </div>
        <div class="detail-row">
          <label>Description</label>
          <p>${this.activeRequest.description}</p>
        </div>
        <div class="detail-row">
          <label>Report Time</label>
          <p>${new Date(this.activeRequest.created_at).toLocaleTimeString()}</p>
        </div>
      </div>
    `;
  },

  renderStatusControls() {
    const btnWay = document.getElementById('btn-status-way');
    const btnArrived = document.getElementById('btn-status-arrived');
    const btnHospital = document.getElementById('btn-status-hospital');
    const btnCompleted = document.getElementById('btn-status-completed');

    // Reset button states
    [btnWay, btnArrived, btnHospital, btnCompleted].forEach(b => {
      b.disabled = true;
      b.classList.remove('current-status', 'completed-status');
    });

    if (!this.activeRequest) return;

    const status = this.activeRequest.status;

    if (status === 'Assigned') {
      btnWay.disabled = false;
    } else if (status === 'On The Way') {
      btnWay.classList.add('current-status');
      btnArrived.disabled = false;
    } else if (status === 'Arrived') {
      btnWay.classList.add('completed-status');
      btnArrived.classList.add('current-status');
      
      // If ambulance, routing to hospital is an option. Others complete directly.
      if (this.selectedType === 'ambulance') {
        btnHospital.disabled = false;
      }
      btnCompleted.disabled = false;
    } else if (status === 'At Hospital') {
      btnWay.classList.add('completed-status');
      btnArrived.classList.add('completed-status');
      btnHospital.classList.add('current-status');
      btnCompleted.disabled = false;
    }
  },

  async updateJobStatus(newStatus) {
    if (!this.activeRequest) return;

    App.showToast("Updating Status", `Setting job status to ${newStatus}...`, "info");

    try {
      // 1. Update request status
      const updatedReq = await API.updateRequest(this.activeRequest.id, { status: newStatus });
      
      // 2. Update responder status to align
      let unitStatus = 'Busy';
      if (newStatus === 'Completed') unitStatus = 'Available';
      await API.updateUnit(this.selectedType, this.selectedId, { status: unitStatus });

      App.showToast("Status Updated", `Job ${this.activeRequest.id} is now: ${newStatus}`, "success");

      // 3. Trigger simulated transit if setting to "On The Way"
      if (newStatus === 'On The Way') {
        this.simulateTransitTo(this.activeRequest.latitude, this.activeRequest.longitude);
      } else {
        // Stop transit timer if setting to other status manually
        if (this.transitInterval) {
          clearInterval(this.transitInterval);
          this.transitInterval = null;
        }
      }

      this.loadTerminalData();
      
      // Refresh dispatcher if active
      if (App.activeRole === 'dispatcher') {
        Dispatcher.loadDispatcherDashboard();
      }

    } catch (err) {
      App.showToast("Error", "Failed to update status.", "danger");
    }
  },

  simulateTransitTo(targetLat, targetLng, onArrivalCallback = null) {
    if (this.transitInterval) clearInterval(this.transitInterval);

    let currentLat = this.activeUnit.latitude;
    let currentLng = this.activeUnit.longitude;

    // Steps configuration (10 steps to reach destination)
    const steps = 10;
    let stepCount = 0;
    const dLat = (targetLat - currentLat) / steps;
    const dLng = (targetLng - currentLng) / steps;

    App.showToast("GPS Navigation", "Unit is navigating to incident scene...", "info");

    this.transitInterval = setInterval(async () => {
      stepCount++;
      currentLat += dLat;
      currentLng += dLng;

      try {
        // Update unit coordinates in backend
        await API.updateUnit(this.selectedType, this.selectedId, {
          latitude: currentLat,
          longitude: currentLng
        });

        // Refresh map coordinates
        this.loadTerminalData();

        // Also refresh dispatcher dashboards and citizen trackers
        if (App.activeRole === 'dispatcher') {
          Dispatcher.loadDispatcherDashboard();
        }

        if (stepCount >= steps) {
          clearInterval(this.transitInterval);
          this.transitInterval = null;
          App.showToast("Arrived", "Responder unit has reached the coordinates.", "success");
          
          if (onArrivalCallback) {
            onArrivalCallback();
          } else {
            // Auto update status to Arrived
            this.updateJobStatus('Arrived');
          }
        }
      } catch (err) {
        clearInterval(this.transitInterval);
        console.error("Error updating tracking coordinates:", err);
      }
    }, 1500);
  },

  async handleHospitalTransport() {
    if (!this.activeRequest || this.selectedType !== 'ambulance') return;

    // Fetch nearest hospital coords
    const hospitals = await API.getHospitals();
    
    // Auto-select Edna Adan Hospital or Hargeisa Group Hospital as destination
    // For demo, let's take hospital 1 (Hargeisa Group Hospital)
    const destinationHospital = hospitals[0];

    App.showToast("Hospital Dispatch", `Transporting patient to ${destinationHospital.hospital_name}...`, "warning");

    try {
      // Update request status
      await API.updateRequest(this.activeRequest.id, { status: 'At Hospital' });

      // Start transit simulation to the Hospital coordinates
      this.simulateTransitTo(destinationHospital.latitude, destinationHospital.longitude, async () => {
        // Once arrived at hospital
        App.showToast("Arrived at Hospital", `Patient admitted at ${destinationHospital.hospital_name}`, "success");
        
        // Subtract bed availability from hospital
        const updatedBeds = Math.max(0, destinationHospital.beds_available - 1);
        await API.updateHospital(destinationHospital.id, { beds_available: updatedBeds });
        
        this.loadTerminalData();
      });

    } catch (err) {
      App.showToast("Error", "Failed to dispatch transport.", "danger");
    }
  },

  async submitFinalReport() {
    const notes = document.getElementById('responder-notes').value;
    if (!notes) {
      App.showToast("Validation Warning", "Please fill in case notes before clearing unit.", "warning");
      return;
    }

    App.showToast("Submitting Report", "Finalizing case notes...", "info");

    try {
      // Update request status to Completed
      await API.updateRequest(this.activeRequest.id, {
        status: 'Completed'
      });

      // Release unit
      await API.updateUnit(this.selectedType, this.selectedId, {
        status: 'Available'
      });

      document.getElementById('responder-notes').value = '';
      App.showToast("Report Finalized", `Incident cleared and unit is now available.`, "success");

      this.activeRequest = null;
      this.loadTerminalData();

      if (App.activeRole === 'dispatcher') {
        Dispatcher.loadDispatcherDashboard();
      }

    } catch (err) {
      App.showToast("Error", "Failed to finalize report.", "danger");
    }
  }
};
