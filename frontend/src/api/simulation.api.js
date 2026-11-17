import axios from 'axios';

const API_BASE = '/api';

const simulationApi = {
  async health() {
    const response = await axios.get(`${API_BASE}/health`);
    return response.data;
  },

  async getConfig() {
    const response = await axios.get(`${API_BASE}/config`);
    return response.data;
  },

  async runSimulation(config) {
    const response = await axios.post(`${API_BASE}/simulation/run`, config);
    return response.data;
  },

  async getSimulation(id) {
    const response = await axios.get(`${API_BASE}/simulation/${id}`);
    return response.data;
  },

  async getSimulationStatus(id) {
    const response = await axios.get(`${API_BASE}/simulation/${id}/status`);
    return response.data;
  },

  async getHistory() {
    const response = await axios.get(`${API_BASE}/simulation/history`);
    return response.data;
  },

  async compareExperiments(config1, config2) {
    const response = await axios.post(`${API_BASE}/simulation/compare`, {
      experiment1: config1,
      experiment2: config2
    });
    return response.data;
  },

  async getAnalytics(id) {
    const response = await axios.get(`${API_BASE}/analytics/${id}`);
    return response.data;
  },

  async exportJson(id) {
    const response = await axios.get(`${API_BASE}/export/${id}/json`);
    return response.data;
  },

  async exportCsv(id) {
    const response = await axios.get(`${API_BASE}/export/${id}/csv`, {
      responseType: 'text'
    });
    return response.data;
  },

  async testConnection() {
    const response = await axios.get(`${API_BASE}/test`);
    return response.data;
  }
};

export default simulationApi;