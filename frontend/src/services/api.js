import axios from 'axios';

const API = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' }
});

// Request interceptor for auth token
API.interceptors.request.use(config => {
    const token = localStorage.getItem('adminToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Response interceptor for error handling
API.interceptors.response.use(
    response => response.data,
    error => {
        const message = error.response?.data?.error || error.message || 'Network error';
        console.error('[API Error]', message);
        return Promise.reject({ message, status: error.response?.status });
    }
);

// ─── Voter APIs ───
export const registerVoter = (data) => API.post('/voters/register', data);
export const getVoterByEpic = (epic) => API.get(`/voters/${epic}`);
export const verifyQR = (data) => API.post('/voters/verify-qr', data);
export const batchRegisterVoters = (voters) => API.post('/voters/batch-register', { voters });

// ─── Booth APIs ───
export const getAllBooths = () => API.get('/booths');
export const getBoothById = (id) => API.get(`/booths/${id}`);
export const getBoothStats = () => API.get('/booths/stats');

// ─── Admin APIs ───
export const adminLogin = (creds) => API.post('/admin/login', creds);
export const getDashboard = () => API.get('/admin/dashboard');
export const triggerAllocation = () => API.post('/admin/allocate');
export const getBlockchainStatus = () => API.get('/admin/blockchain-status');
export const exportAllocations = () => API.get('/admin/export');

export default API;
