// ERS Leaflet Map Manager
const ERSMap = {
  dispatcherMap: null,
  responderMap: null,
  dispatcherMarkers: [],
  responderMarkers: [],
  routePolylines: {},
  heatmapCircles: [],
  heatmapVisible: false,

  // Center Coordinates for Hargeisa, Somaliland
  centerLat: 9.5624,
  centerLng: 44.0677,

  createIcon(iconClass, colorClass, pulse = false) {
    const pulseClass = pulse ? 'pulse-marker' : '';
    return L.divIcon({
      html: `<div class="map-icon-marker ${colorClass} ${pulseClass}"><i class="${iconClass}"></i></div>`,
      className: 'custom-leaflet-marker',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -17]
    });
  },

  initDispatcherMap(containerId) {
    if (this.dispatcherMap) return;

    this.dispatcherMap = L.map(containerId).setView([this.centerLat, this.centerLng], 14);

    // Standard OpenStreetMap Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.dispatcherMap);
  },

  initResponderMap(containerId) {
    if (this.responderMap) return;

    this.responderMap = L.map(containerId).setView([this.centerLat, this.centerLng], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.responderMap);
  },

  clearDispatcherMarkers() {
    this.dispatcherMarkers.forEach(m => this.dispatcherMap.removeLayer(m));
    this.dispatcherMarkers = [];
    Object.values(this.routePolylines).forEach(p => this.dispatcherMap.removeLayer(p));
    this.routePolylines = {};
  },

  updateDispatcherMap(requests, units, hospitals) {
    if (!this.dispatcherMap) return;
    this.clearDispatcherMarkers();

    // 1. Add Hospitals
    hospitals.forEach(h => {
      const icon = this.createIcon('fa-solid fa-hospital', 'green');
      const marker = L.marker([h.latitude, h.longitude], { icon }).addTo(this.dispatcherMap);
      marker.bindPopup(`
        <div style="font-family: var(--font-body)">
          <strong style="color:var(--color-success)">${h.hospital_name}</strong><br>
          Beds Available: ${h.beds_available}<br>
          ICU Beds: ${h.icu_beds}<br>
          Doctors Available: ${h.doctors_available}
        </div>
      `);
      this.dispatcherMarkers.push(marker);
    });

    // 2. Add Responders
    const addResponders = (list, iconClass, colorClass, type) => {
      list.forEach(u => {
        const icon = this.createIcon(iconClass, u.status === 'Available' ? colorClass : 'purple');
        const marker = L.marker([u.latitude, u.longitude], { icon }).addTo(this.dispatcherMap);
        marker.bindPopup(`
          <div style="font-family: var(--font-body)">
            <strong>${u.vehicle_number || u.driver_name}</strong> (${type.toUpperCase()})<br>
            Driver/Officer: ${u.driver_name || u.station_name}<br>
            Status: <span class="badge ${u.status === 'Available' ? 'badge-success' : 'badge-warning'}">${u.status}</span>
          </div>
        `);
        this.dispatcherMarkers.push(marker);
        u.markerRef = marker; // save ref
      });
    };

    addResponders(units.ambulances, 'fa-solid fa-truck-medical', 'blue', 'ambulance');
    addResponders(units.police, 'fa-solid fa-shield-halved', 'blue', 'police');
    addResponders(units.fire, 'fa-solid fa-fire-extinguisher', 'orange', 'fire');

    // 3. Add Emergency Requests (Incidents)
    requests.forEach(r => {
      if (r.status === 'Completed') return; // Hide completed incidents from active board

      const isPending = r.status === 'Pending';
      const icon = this.createIcon('fa-solid fa-triangle-exclamation', 'red', isPending);
      const marker = L.marker([r.latitude, r.longitude], { icon }).addTo(this.dispatcherMap);

      const assignBtnHtml = isPending 
        ? `<button class="btn btn-accent btn-sm mt-2 w-full" onclick="Dispatcher.showAssignModal('${r.id}')"><i class="fa-solid fa-truck-fire"></i> Dispatch Team</button>`
        : `<div class="mt-2"><span class="badge badge-warning">Assigned to ${r.assigned_unit_type.toUpperCase()} #${r.assigned_unit_id}</span></div>`;

      marker.bindPopup(`
        <div style="font-family: var(--font-body); min-width: 180px;">
          <div class="flex justify-between align-center">
            <strong class="text-danger">${r.emergency_type}</strong>
            <span class="badge ${r.priority === 'Critical' ? 'badge-critical' : 'badge-warning'}">${r.priority}</span>
          </div>
          <span style="font-size:0.75rem; color:var(--text-secondary)">ID: ${r.id}</span>
          <p style="font-size:0.8rem; margin-top:0.4rem;">${r.description}</p>
          ${assignBtnHtml}
        </div>
      `);
      this.dispatcherMarkers.push(marker);

      // 4. Draw Polyline Route if assigned and unit position is available
      if (r.assigned_unit_type && r.assigned_unit_id) {
        let matchedUnit = null;
        if (r.assigned_unit_type === 'ambulance') matchedUnit = units.ambulances.find(u => u.id === r.assigned_unit_id);
        else if (r.assigned_unit_type === 'police') matchedUnit = units.police.find(u => u.id === r.assigned_unit_id);
        else if (r.assigned_unit_type === 'fire') matchedUnit = units.fire.find(u => u.id === r.assigned_unit_id);

        if (matchedUnit) {
          const latlngs = [
            [matchedUnit.latitude, matchedUnit.longitude],
            [r.latitude, r.longitude]
          ];
          const polyline = L.polyline(latlngs, { color: '#8b5cf6', weight: 4, dashArray: '5, 10', opacity: 0.8 }).addTo(this.dispatcherMap);
          this.routePolylines[r.id] = polyline;
        }
      }
    });

    // Redraw heatmap if it was visible
    if (this.heatmapVisible) {
      this.drawHeatmap();
    }
  },

  updateResponderMap(request, unit) {
    if (!this.responderMap) return;

    // Clear old markers
    this.responderMarkers.forEach(m => this.responderMap.removeLayer(m));
    this.responderMarkers = [];

    if (!unit) return;

    // Place responder marker
    const unitIcon = this.createIcon(
      unit.vehicle_number.includes('AMB') ? 'fa-solid fa-truck-medical' : 
      unit.vehicle_number.includes('POL') ? 'fa-solid fa-shield-halved' : 'fa-solid fa-fire-extinguisher', 
      'blue'
    );
    const unitMarker = L.marker([unit.latitude, unit.longitude], { icon: unitIcon }).addTo(this.responderMap);
    unitMarker.bindPopup(`<strong>Your Unit: ${unit.vehicle_number}</strong>`);
    this.responderMarkers.push(unitMarker);

    this.responderMap.setView([unit.latitude, unit.longitude], 15);

    if (request && request.status !== 'Completed') {
      // Place patient incident marker
      const incidentIcon = this.createIcon('fa-solid fa-circle-exclamation', 'red', true);
      const incidentMarker = L.marker([request.latitude, request.longitude], { icon: incidentIcon }).addTo(this.responderMap);
      incidentMarker.bindPopup(`<strong>Incident: ${request.emergency_type}</strong><br>${request.description}`);
      this.responderMarkers.push(incidentMarker);

      // Route
      const latlngs = [
        [unit.latitude, unit.longitude],
        [request.latitude, request.longitude]
      ];
      const polyline = L.polyline(latlngs, { color: '#ef4444', weight: 5, opacity: 0.8 }).addTo(this.responderMap);
      this.responderMarkers.push(polyline);

      // Fit bounds
      const bounds = L.latLngBounds(latlngs);
      this.responderMap.fitBounds(bounds, { padding: [50, 50] });
    }
  },

  drawHeatmap() {
    // Clear old heatmap layers
    this.heatmapCircles.forEach(c => this.dispatcherMap.removeLayer(c));
    this.heatmapCircles = [];

    // Predefined High Risk zones in Hargeisa (Accidents, Floods, Crimes)
    const riskZones = [
      { coords: [9.5615, 44.0645], radius: 250, color: '#ef4444', label: 'Accident Risk Zone (Group Hospital intersection)' },
      { coords: [9.5630, 44.0610], radius: 300, color: '#a855f7', label: 'Crime Hotspot (Central Market)' },
      { coords: [9.5550, 44.0680], radius: 400, color: '#3b82f6', label: 'Flood Risk (River Dooxada Valley)' },
      { coords: [9.5592, 44.0795], radius: 200, color: '#ef4444', label: 'Accident Risk Zone (Edna Road)' }
    ];

    riskZones.forEach(zone => {
      const circle = L.circle(zone.coords, {
        color: zone.color,
        fillColor: zone.color,
        fillOpacity: 0.25,
        radius: zone.radius,
        weight: 1
      }).addTo(this.dispatcherMap);
      circle.bindPopup(`<strong>${zone.label}</strong>`);
      this.heatmapCircles.push(circle);
    });
  },

  toggleHeatmap() {
    this.heatmapVisible = !this.heatmapVisible;
    if (this.heatmapVisible) {
      this.drawHeatmap();
      return true;
    } else {
      this.heatmapCircles.forEach(c => this.dispatcherMap.removeLayer(c));
      this.heatmapCircles = [];
      return false;
    }
  }
};
