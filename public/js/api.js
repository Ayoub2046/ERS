// ERS Front-end API wrapper
const API = {
  async fetchJson(url, options = {}) {
    try {
      const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || `HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`API Error calling ${url}:`, error);
      throw error;
    }
  },

  async login(email, password) {
    return this.fetchJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  async register(full_name, phone, email, password, role) {
    return this.fetchJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, phone, email, password, role })
    });
  },

  async getRequests() {
    return this.fetchJson('/api/requests');
  },

  async createRequest(requestData) {
    return this.fetchJson('/api/requests', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });
  },

  async updateRequest(id, updateData) {
    return this.fetchJson(`/api/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });
  },

  async getUnits() {
    return this.fetchJson('/api/units');
  },

  async updateUnit(type, id, updateData) {
    return this.fetchJson(`/api/units/${type}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });
  },

  async getHospitals() {
    return this.fetchJson('/api/hospitals');
  },

  async updateHospital(id, updateData) {
    return this.fetchJson(`/api/hospitals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });
  },

  async getNotifications() {
    return this.fetchJson('/api/notifications');
  },

  async classifyAI(media_type, content) {
    return this.fetchJson('/api/ai/classify', {
      method: 'POST',
      body: JSON.stringify({ media_type, content })
    });
  }
};
