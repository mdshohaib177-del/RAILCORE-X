import axios from 'axios';

const API_BASE = '/api';

export const simulationApi = {
  async simulate(config) {
    const response = await axios.post(`${API_BASE}/simulate`, config);
    return response.data;
  },

  async getConfig() {
    const response = await axios.get(`${API_BASE}/config`);
    return response.data;
  },

  async testConnection() {
    const response = await axios.get(`${API_BASE}/test`);
    return response.data;
  }
};

export default simulationApi;