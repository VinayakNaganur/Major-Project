import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('instadex_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('instadex_token');
      localStorage.removeItem('instadex_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth Services ───────────────────────────────────────────────────────────
export const authAPI = {
  login: (credentials) => {
    const formData = new URLSearchParams();
    formData.append('username', credentials.email);
    formData.append('password', credentials.password);
    return api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// ─── Scan / Analysis Services ─────────────────────────────────────────────────
export const scanAPI = {
  /**
   * Upload & analyze a scan
   * @param {FormData} formData - contains 'file' and 'scan_type'
   */
  analyze: (formData) =>
    api.post('/reports/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000, // 2 min for ML inference
    }),

  /**
   * Poll analysis result by ID
   */
  getResult: (id) => api.get(`/reports/${id}`),

  /**
   * Get all reports for the authenticated user
   */
  getReports: (params = {}) => api.get('/reports', { params }),

  /**
   * Get a single report by ID
   */
  getReport: (id) => api.get(`/reports/${id}`),

  /**
   * Delete a report
   */
  deleteReport: (id) => api.delete(`/reports/${id}`),

  /**
   * Download report PDF
   */
  downloadReport: (id) =>
    api.get(`/reports/${id}/download-pdf`, { responseType: 'blob' }),
};

/**
 * Get full URL for an uploaded file
 */
export const getFileUrl = (filename) => {
  if (!filename) return null;
  const baseUrl = import.meta.env.VITE_API_URL || '';
  // If we have a proxy, we use /api/uploads. If not, we use the direct backend URL.
  const prefix = baseUrl ? `${baseUrl}/uploads` : '/api/uploads';
  return `${prefix}/${filename}`;
};

// ─── Mock data for development (used when backend is not available) ────────────
export const mockReports = [
  {
    id: 'rpt-001',
    scan_type: 'CT Scan',
    detected_issue: 'Mild Pulmonary Edema',
    severity: 'Low',
    confidence: 87.3,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    status: 'completed',
    explanation: 'A slight accumulation of fluid in the lungs was detected. This is a mild case and typically manageable with medication and regular monitoring.',
  },
  {
    id: 'rpt-002',
    scan_type: 'MRI Scan',
    detected_issue: 'Herniated Disc L4-L5',
    severity: 'Medium',
    confidence: 92.1,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    status: 'completed',
    explanation: 'A herniated disc between the 4th and 5th lumbar vertebrae was identified. This can cause lower back pain and may require physical therapy.',
  },
  {
    id: 'rpt-003',
    scan_type: 'X-Ray',
    detected_issue: 'No Abnormalities Detected',
    severity: 'Low',
    confidence: 96.5,
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
    status: 'completed',
    explanation: 'The chest X-ray appears normal with no visible abnormalities. Lung fields are clear and heart size is within normal limits.',
  },
];

export default api;
