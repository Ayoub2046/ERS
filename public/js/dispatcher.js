// ERS Dispatcher Control Room Module
const Dispatcher = {
  selectedRequestId: null,
  activeFilter: 'all',

  init() {
    this.setupEventListeners();
    this.loadDispatcherDashboard();
  },

  setupEventListeners() {
    // Unit category filter tabs
    const tabs = document.querySelectorAll('.unit-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.activeFilter = tab.getAttribute('data-unit-tab');
        this.renderUnitsList();
      });
    });

    // Heatmap toggler
    const toggleHeatmapBtn = document.getElementById('toggle-heatmap');
    if (toggleHeatmapBtn) {
      toggleHeatmapBtn.addEventListener('click', () => {
        const active = ERSMap.toggleHeatmap();
        if (active) {
          toggleHeatmapBtn.classList.remove('btn-secondary');
          toggleHeatmapBtn.classList.add('btn-accent');
          App.showToast("GIS Heatmap", "Historical risk zones loaded.", "info");
        } else {
          toggleHeatmapBtn.classList.remove('btn-accent');
          toggleHeatmapBtn.classList.add('btn-secondary');
          App.showToast("GIS Heatmap", "Risk heatmap overlay disabled.", "info");
        }
      });
    }
  },

  async loadDispatcherDashboard() {
    try {
      const requests = await API.getRequests();
      const units = await API.getUnits();
      const hospitals = await API.getHospitals();

      this.renderTriageList(requests);
      this.renderUnitsList(units);

      // Render the Map markers
      ERSMap.updateDispatcherMap(requests, units, hospitals);

      // Update triage count label
      const activeCount = requests.filter(r => r.status !== 'Completed').length;
      document.getElementById('triage-count').textContent = activeCount;

    } catch (err) {
      console.error("Error loading dispatcher dashboard:", err);
    }
  },

  renderTriageList(requests) {
    const listContainer = document.getElementById('triage-list');
    listContainer.innerHTML = '';

    const activeRequests = requests.filter(r => r.status !== 'Completed');

    if (activeRequests.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state" style="padding: 1.5rem 0.5rem">
          <i class="fa-solid fa-square-check" style="font-size: 2rem;"></i>
          <p>Triage queue is empty. No active emergencies.</p>
        </div>
      `;
      return;
    }

    // Sort requests by priority (Critical > High > Medium > Low) and date
    const priorityWeights = { Critical: 4, High: 3, Medium: 2, Low: 1 };
    activeRequests.sort((a, b) => {
      const weightA = priorityWeights[a.priority] || 0;
      const weightB = priorityWeights[b.priority] || 0;
      if (weightB !== weightA) return weightB - weightA;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    activeRequests.forEach(r => {
      const item = document.createElement('div');
      
      const priorityClass = `${r.priority.toLowerCase()}-priority`;
      const selectedClass = this.selectedRequestId === r.id ? 'selected' : '';
      
      item.className = `request-item ${priorityClass} ${selectedClass}`;
      item.dataset.id = r.id;

      let statusBadge = 'badge-critical';
      if (r.status === 'Assigned') statusBadge = 'badge-info';
      if (r.status === 'On The Way') statusBadge = 'badge-warning';
      if (r.status === 'Arrived') statusBadge = 'badge-success';

      const timeAgo = this.formatTimeAgo(r.created_at);

      item.innerHTML = `
        <div class="request-meta-header">
          <span class="request-id">${r.id}</span>
          <span class="badge ${statusBadge}">${r.status}</span>
        </div>
        <div class="request-item-type text-danger">${r.emergency_type}</div>
        <div class="request-item-desc">${r.description}</div>
        <div class="request-item-footer">
          <span><i class="fa-solid fa-clock"></i> ${timeAgo}</span>
          <span>Priority: <strong>${r.priority}</strong></span>
        </div>
        ${r.status === 'Pending' ? `
          <button class="btn btn-accent btn-sm w-full mt-2" onclick="event.stopPropagation(); Dispatcher.showAssignModal('${r.id}')">
            <i class="fa-solid fa-truck-fire"></i> Dispatch Team
          </button>
        ` : `
          <div class="mt-2 text-right" style="font-size:0.7rem; color:var(--text-muted)">
            Assigned: ${r.assigned_unit_type.toUpperCase()} #${r.assigned_unit_id}
          </div>
        `}
      `;

      item.addEventListener('click', () => {
        this.selectedRequestId = r.id;
        this.loadDispatcherDashboard(); // Reload to highlight on map and selection
        
        // Pan map to incident coordinates
        if (ERSMap.dispatcherMap) {
          ERSMap.dispatcherMap.setView([r.latitude, r.longitude], 16);
        }
      });

      listContainer.appendChild(item);
    });
  },

  async renderUnitsList(cachedUnits) {
    const listContainer = document.getElementById('dispatcher-units-list');
    listContainer.innerHTML = '';

    try {
      const units = cachedUnits || await API.getUnits();
      
      // Combine units based on filter
      let mergedUnits = [];
      if (this.activeFilter === 'all' || this.activeFilter === 'ambulance') {
        units.ambulances.forEach(u => mergedUnits.push({ ...u, type: 'ambulance', icon: 'fa-truck-medical', color: 'blue' }));
      }
      if (this.activeFilter === 'all' || this.activeFilter === 'police') {
        units.police.forEach(u => mergedUnits.push({ ...u, type: 'police', icon: 'fa-shield-halved', color: 'blue' }));
      }
      if (this.activeFilter === 'all' || this.activeFilter === 'fire') {
        units.fire.forEach(u => mergedUnits.push({ ...u, type: 'fire', icon: 'fa-fire-extinguisher', color: 'orange' }));
      }

      if (mergedUnits.length === 0) {
        listContainer.innerHTML = '<p class="text-muted text-center py-3">No units found.</p>';
        return;
      }

      mergedUnits.forEach(u => {
        const item = document.createElement('div');
        item.className = 'unit-item';
        
        let statusClass = 'badge-success';
        if (u.status === 'Assigned') statusClass = 'badge-info';
        if (['On The Way', 'Arrived', 'Patient Picked', 'At Hospital'].includes(u.status)) statusClass = 'badge-warning';

        item.innerHTML = `
          <div class="unit-details">
            <i class="fa-solid ${u.icon} unit-icon ${u.type}"></i>
            <div>
              <span class="unit-name">${u.vehicle_number}</span>
              <span class="unit-driver">${u.driver_name || u.station_name}</span>
            </div>
          </div>
          <div>
            <span class="badge ${statusClass}">${u.status}</span>
          </div>
        `;
        listContainer.appendChild(item);
      });
    } catch (err) {
      console.error(err);
      listContainer.innerHTML = '<p class="text-danger">Error loading units.</p>';
    }
  },

  async showAssignModal(requestId) {
    this.selectedRequestId = requestId;
    const requests = await API.getRequests();
    const request = requests.find(r => r.id === requestId);
    if (!request) return;

    const units = await API.getUnits();
    
    // Choose appropriate unit list based on emergency type
    let unitType = 'ambulance';
    let availableList = [];
    let unitLabel = 'Ambulance';
    
    if (['Fire Emergency', 'Building Collapse'].includes(request.emergency_type)) {
      unitType = 'fire';
      availableList = units.fire;
      unitLabel = 'Fire Engines';
    } else if (['Security Emergency'].includes(request.emergency_type)) {
      unitType = 'police';
      availableList = units.police;
      unitLabel = 'Police Patrols';
    } else {
      unitType = 'ambulance';
      availableList = units.ambulances;
      unitLabel = 'Ambulances';
    }

    // Filter available units
    const available = availableList.filter(u => u.status === 'Available');

    // Create modal DOM dynamically
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.style = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:9000;';

    let unitOptionsHtml = '';
    if (available.length === 0) {
      unitOptionsHtml = `<p class="text-danger my-3">No available ${unitLabel} units at this time.</p>`;
    } else {
      unitOptionsHtml = `
        <div class="form-group my-3">
          <label>Select ${unitLabel} Unit</label>
          <select id="modal-select-unit" class="form-control mt-2">
            ${available.map(u => `<option value="${u.id}">${u.vehicle_number} - ${u.driver_name || u.station_name}</option>`).join('')}
          </select>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="card glass-card" style="width:100%; max-width:400px; padding:2rem;">
        <div class="card-header">
          <h3>Dispatch responder team</h3>
          <p>Request ID: ${request.id}</p>
        </div>
        <div class="card-body">
          <div style="font-size:0.9rem; background:rgba(0,0,0,0.2); padding:0.75rem; border-radius:8px;">
            <strong>Category:</strong> ${request.emergency_type}<br>
            <strong>Location:</strong> ${request.latitude.toFixed(4)}, ${request.longitude.toFixed(4)}<br>
            <strong>Description:</strong> ${request.description}
          </div>
          ${unitOptionsHtml}
          <div class="flex gap-2 mt-4">
            <button class="btn btn-secondary w-full" onclick="this.closest('.modal-backdrop').remove()">Cancel</button>
            ${available.length > 0 ? `
              <button class="btn btn-accent w-full" onclick="Dispatcher.confirmDispatch('${request.id}', '${unitType}')">Confirm Dispatch</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  async confirmDispatch(requestId, unitType) {
    const select = document.getElementById('modal-select-unit');
    if (!select) return;
    const unitId = parseInt(select.value);

    App.showToast("Dispatching", "Notifying responder unit...", "info");

    try {
      // 1. Assign unit to request
      await API.updateRequest(requestId, {
        status: 'Assigned',
        assigned_unit_type: unitType,
        assigned_unit_id: unitId
      });

      // 2. Remove modal
      const modal = document.querySelector('.modal-backdrop');
      if (modal) modal.remove();

      App.showToast("Dispatched", `Incident ${requestId} assigned to ${unitType} #${unitId}`, "success");
      
      // 3. Reload dashboard
      this.loadDispatcherDashboard();

      // Trigger tracking update on Citizen Portal if active
      if (Citizen.activeRequestId === requestId) {
        Citizen.renderActiveRequestTracker();
      }

    } catch (err) {
      App.showToast("Error", "Failed to dispatch unit.", "danger");
    }
  },

  formatTimeAgo(isoString) {
    const date = new Date(isoString);
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = Math.floor(seconds / 3600);

    if (interval >= 1) {
      return `${interval}h ago`;
    }
    interval = Math.floor(seconds / 60);
    if (interval >= 1) {
      return `${interval}m ago`;
    }
    return `Just now`;
  }
};
