// ERS Main Orchestrator App
const App = {
  activeRole: 'citizen',
  currentUser: { id: 2, full_name: "Ayuob Adan Abdi", role: "Citizen" }, // Default simulated user
  pollInterval: null,
  knownIncidents: new Set(),

  init() {
    this.setupRoleSwitcher();
    this.initModules();
    this.startPolling();
    this.showToast("Welcome to ERS", "Logged in as Ayuob Adan Abdi (Citizen Portal)", "success");
  },

  setupRoleSwitcher() {
    const buttons = document.querySelectorAll('.role-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        buttons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const newRole = btn.getAttribute('data-role');
        this.switchRoleView(newRole);
      });
    });
  },

  switchRoleView(role) {
    this.activeRole = role;

    // Toggle View sections
    const views = ['citizen', 'dispatcher', 'responder', 'hospital', 'analytics'];
    views.forEach(v => {
      const el = document.getElementById(`${v}-view`);
      if (el) {
        if (v === role) el.classList.add('active');
        else el.classList.remove('active');
      }
    });

    // Handle map/chart setups depending on which role was loaded
    if (role === 'dispatcher') {
      ERSMap.initDispatcherMap('dispatcher-map');
      Dispatcher.init();
      // Force immediate resize of leaflet maps when loaded in hidden containers
      setTimeout(() => {
        if (ERSMap.dispatcherMap) ERSMap.dispatcherMap.invalidateSize();
      }, 200);
    } else if (role === 'responder') {
      ERSMap.initResponderMap('responder-map');
      Responder.init();
      setTimeout(() => {
        if (ERSMap.responderMap) ERSMap.responderMap.invalidateSize();
      }, 200);
    } else if (role === 'hospital') {
      Hospital.init();
    } else if (role === 'analytics') {
      ERSAnalytics.init();
    } else if (role === 'citizen') {
      Citizen.renderActiveRequestTracker();
    }
  },

  initModules() {
    // Initialize components
    Citizen.init();
    ERSAI.init();
  },

  startPolling() {
    if (this.pollInterval) clearInterval(this.pollInterval);
    
    // Poll the backend every 3 seconds for updates
    this.pollInterval = setInterval(() => this.pollUpdates(), 3000);
  },

  async pollUpdates() {
    try {
      // 1. Fetch requests
      const requests = await API.getRequests();
      
      // 2. Alert Dispatcher/Hospital if there are brand new incidents
      requests.forEach(r => {
        if (!this.knownIncidents.has(r.id)) {
          this.knownIncidents.add(r.id);
          
          // Only pop toast for requests that are not completed (e.g. freshly made)
          if (r.status === 'Pending') {
            this.showToast(`Emergency Reported: ${r.id}`, `${r.emergency_type} at ${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}`, 'danger');
          }
        }
      });

      // 3. Update view-specific elements dynamically in background
      if (this.activeRole === 'dispatcher') {
        Dispatcher.loadDispatcherDashboard();
      } else if (this.activeRole === 'citizen') {
        Citizen.renderActiveRequestTracker();
      } else if (this.activeRole === 'responder') {
        Responder.loadTerminalData();
      } else if (this.activeRole === 'hospital') {
        Hospital.renderIncomingTransports();
        Hospital.renderAllHospitalsOverview();
      } else if (this.activeRole === 'analytics') {
        // Just pull data to keep KPIs synced without resetting entire charts frequently
        const total = requests.length;
        const completed = requests.filter(r => r.status === 'Completed').length;
        const rate = total > 0 ? Math.round((completed / total) * 100) : 100;
        document.getElementById('kpi-total-incidents').textContent = total;
        document.getElementById('kpi-resolved').textContent = `${rate}%`;
      }

    } catch (err) {
      console.warn("Polling request failed:", err.message);
    }
  },

  showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'danger') icon = 'fa-triangle-exclamation';
    if (type === 'warning') icon = 'fa-bell';
    if (type === 'success') icon = 'fa-circle-check';

    toast.innerHTML = `
      <i class="fa-solid ${icon}"></i>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div>${message}</div>
      </div>
    `;

    container.appendChild(toast);

    // Slide out and remove toast
    setTimeout(() => {
      toast.style.animation = 'slideIn 0.3s ease-out reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
};

// Start application when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
  App.init();
});
