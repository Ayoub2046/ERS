// ERS Hospital Dashboard Module
const Hospital = {
  selectedHospitalId: 1,

  init() {
    this.setupEventListeners();
    this.loadHospitalDashboard();
  },

  setupEventListeners() {
    // Select hospital selector
    const selectHosp = document.getElementById('select-manage-hospital');
    if (selectHosp) {
      selectHosp.addEventListener('change', (e) => {
        this.selectedHospitalId = parseInt(e.target.value);
        this.loadHospitalDetails();
      });
    }

    // Sliders input event to show current numerical value
    const sliders = [
      { slider: 'slider-beds', label: 'val-beds' },
      { slider: 'slider-icu', label: 'val-icu' },
      { slider: 'slider-doctors', label: 'val-doctors' },
      { slider: 'slider-blood', label: 'val-blood' }
    ];

    sliders.forEach(pair => {
      const el = document.getElementById(pair.slider);
      if (el) {
        el.addEventListener('input', (e) => {
          document.getElementById(pair.label).textContent = e.target.value;
        });
      }
    });

    // Save resources button
    document.getElementById('save-hospital-resources').addEventListener('click', () => this.saveResources());
  },

  async loadHospitalDashboard() {
    await this.loadHospitalDetails();
    await this.renderIncomingTransports();
    await this.renderAllHospitalsOverview();
  },

  async loadHospitalDetails() {
    try {
      const hospitals = await API.getHospitals();
      const hosp = hospitals.find(h => h.id === this.selectedHospitalId);
      
      if (!hosp) return;

      // Set sliders
      document.getElementById('slider-beds').value = hosp.beds_available;
      document.getElementById('val-beds').textContent = hosp.beds_available;

      document.getElementById('slider-icu').value = hosp.icu_beds;
      document.getElementById('val-icu').textContent = hosp.icu_beds;

      document.getElementById('slider-doctors').value = hosp.doctors_available;
      document.getElementById('val-doctors').textContent = hosp.doctors_available;

      document.getElementById('slider-blood').value = hosp.blood_bags_available;
      document.getElementById('val-blood').textContent = hosp.blood_bags_available;

    } catch (err) {
      console.error(err);
    }
  },

  async saveResources() {
    const beds = document.getElementById('slider-beds').value;
    const icu = document.getElementById('slider-icu').value;
    const doc = document.getElementById('slider-doctors').value;
    const blood = document.getElementById('slider-blood').value;

    App.showToast("Saving Data", "Updating resource database...", "info");

    try {
      await API.updateHospital(this.selectedHospitalId, {
        beds_available: beds,
        icu_beds: icu,
        doctors_available: doc,
        blood_bags_available: blood
      });

      App.showToast("Capacity Saved", "Hospital capacity updated successfully.", "success");
      
      this.loadHospitalDashboard();

      // Refresh dispatcher since it contains hospital details in popups
      if (App.activeRole === 'dispatcher') {
        Dispatcher.loadDispatcherDashboard();
      }

    } catch (err) {
      App.showToast("Error", "Failed to update hospital capacity.", "danger");
    }
  },

  async renderIncomingTransports() {
    const container = document.getElementById('hospital-alerts-list');
    const badge = document.getElementById('hospital-alert-count');
    
    try {
      const requests = await API.getRequests();
      const units = await API.getUnits();

      // Filter requests which are being transported by ambulance
      // i.e. status is 'On The Way', 'Arrived', or 'At Hospital' and assigned to ambulance
      const transportRequests = requests.filter(r => 
        ['On The Way', 'Arrived', 'At Hospital'].includes(r.status) &&
        r.assigned_unit_type === 'ambulance' &&
        r.status !== 'Completed'
      );

      badge.textContent = `${transportRequests.length} ACTIVE`;

      if (transportRequests.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <i class="fa-solid fa-bed-pulse"></i>
            <p>No ambulances currently en route or admitting patients.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = '';
      transportRequests.forEach(r => {
        const amb = units.ambulances.find(u => u.id === r.assigned_unit_id);
        const name = amb ? amb.vehicle_number : `Ambulance #${r.assigned_unit_id}`;
        const driver = amb ? amb.driver_name : 'Unknown';

        const card = document.createElement('div');
        card.className = 'request-item critical-priority mt-2';
        card.innerHTML = `
          <div class="flex justify-between align-center">
            <strong>${r.emergency_type}</strong>
            <span class="badge badge-critical">${r.status}</span>
          </div>
          <p class="text-secondary mt-1" style="font-size:0.8rem">${r.description}</p>
          <div class="flex justify-between align-center mt-3" style="font-size:0.75rem; color:var(--text-secondary)">
            <span><i class="fa-solid fa-truck-medical"></i> ${name} (${driver})</span>
            <span>Ref: <strong>${r.id}</strong></span>
          </div>
        `;
        container.appendChild(card);
      });

    } catch (err) {
      console.error(err);
      container.innerHTML = '<p class="text-danger">Failed to fetch incoming transports.</p>';
    }
  },

  async renderAllHospitalsOverview() {
    const container = document.getElementById('hospital-grid-overview');
    if (!container) return;

    try {
      const hospitals = await API.getHospitals();
      container.innerHTML = '';

      hospitals.forEach(h => {
        const card = document.createElement('div');
        card.className = 'hospital-mini-card';
        
        // Bed percentage for progress bar
        const totalBeds = 50; // Mock Max Beds limit
        const pct = Math.min(100, Math.ceil((h.beds_available / totalBeds) * 100));
        let progressColor = 'bg-success';
        if (pct < 30) progressColor = 'bg-danger';
        else if (pct < 60) progressColor = 'bg-warning';

        card.innerHTML = `
          <h4>${h.hospital_name}</h4>
          <div class="capacity-stat">
            <label>General Beds Available</label>
            <span>${h.beds_available}</span>
          </div>
          <div class="progress-bar mb-3" style="margin-bottom:0.75rem"><div class="progress-fill ${progressColor}" style="width: ${pct}%"></div></div>
          
          <div class="capacity-stat">
            <label>ICU Beds</label>
            <span>${h.icu_beds} Available</span>
          </div>

          <div class="capacity-stat">
            <label>On-Duty Doctors</label>
            <span>${h.doctors_available} Active</span>
          </div>

          <div class="capacity-stat">
            <label>Blood Stock</label>
            <span>${h.blood_bags_available} Units</span>
          </div>
        `;
        container.appendChild(card);
      });
    } catch (err) {
      console.error(err);
    }
  }
};
