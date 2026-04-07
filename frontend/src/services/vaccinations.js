import api from './api';

export const vaccinationsService = {
    // Get vaccine schedule for a child
    getSchedule: async (childId) => {
        const response = await api.get(`/vaccinations/schedule/${childId}`);
        return response.data;
    },

    // Administer a vaccine
    administer: async (childId, vaccineName, batchNumber) => {
        const response = await api.post(`/vaccinations/administer/${childId}/${encodeURIComponent(vaccineName)}?batch_number=${batchNumber}`);
        return response.data;
    },

    // Get upcoming vaccinations (next 30 days)
    getUpcoming: async () => {
        const response = await api.get('/vaccinations/upcoming');
        return response.data;
    },

    // Get all vaccines
    getAllVaccines: async () => {
        const response = await api.get('/vaccinations/vaccines');
        return response.data;
    },

    // Get vaccination coverage statistics
    getCoverage: async () => {
        const response = await api.get('/vaccinations/coverage');
        return response.data;
    },

    // Get child's vaccination history
    getHistory: async (childId) => {
        const response = await api.get(`/vaccinations/history/${childId}`);
        return response.data;
    },

    // Get overdue vaccinations
    getOverdue: async () => {
        const response = await api.get('/vaccinations/overdue');
        return response.data;
    },

    // Send vaccine reminder to mother
    sendReminder: async (childId) => {
        const response = await api.post(`/communication/sms/vaccine-reminder/${childId}`);
        return response.data;
    }
};

export default vaccinationsService;