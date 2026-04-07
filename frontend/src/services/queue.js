import api from './api';

export const queueService = {
    // Get current queue
    getQueue: async () => {
        const response = await api.get('/queue/');
        return response.data;
    },

    // Get queue statistics
    getStats: async () => {
        const response = await api.get('/queue/stats');
        return response.data;
    },

    // Call next patient
    callNext: async () => {
        const response = await api.post('/queue/call-next');
        return response.data;
    },

    // Complete appointment
    complete: async (queueId) => {
        const response = await api.post(`/queue/${queueId}/complete`);
        return response.data;
    },

    // Get patient position in queue
    getPosition: async (patientId) => {
        const response = await api.get(`/queue/position/${patientId}`);
        return response.data;
    },

    // Bypass queue for emergency
    emergencyBypass: async (patientId) => {
        const response = await api.post(`/queue/emergency-bypass/${patientId}`);
        return response.data;
    },

    // Get wait time estimate
    getWaitTime: async () => {
        const response = await api.get('/queue/wait-time');
        return response.data;
    }
};

export default queueService;