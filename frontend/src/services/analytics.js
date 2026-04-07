import api from './api';

export const analyticsService = {
    // Get dashboard summary
    getDashboardSummary: async () => {
        const response = await api.get('/analytics/dashboard/summary');
        return response.data;
    },

    // Get patient trends
    getPatientTrends: async (days = 30) => {
        const response = await api.get(`/analytics/patients/trends?days=${days}`);
        return response.data;
    },

    // Get queue analytics
    getQueueAnalytics: async (days = 7) => {
        const response = await api.get(`/analytics/queue/analytics?days=${days}`);
        return response.data;
    },

    // Get appointment analytics
    getAppointmentAnalytics: async (days = 30) => {
        const response = await api.get(`/analytics/appointments/analytics?days=${days}`);
        return response.data;
    },

    // Get vaccination coverage
    getVaccinationCoverage: async () => {
        const response = await api.get('/analytics/vaccinations/coverage');
        return response.data;
    },

    // Get staff performance
    getStaffPerformance: async (days = 30) => {
        const response = await api.get(`/analytics/performance/staff?days=${days}`);
        return response.data;
    },

    // Get daily report
    getDailyReport: async (date = null) => {
        const url = date ? `/analytics/reports/daily?date=${date}` : '/analytics/reports/daily';
        const response = await api.get(url);
        return response.data;
    },

    // Get monthly report
    getMonthlyReport: async (year, month) => {
        const response = await api.get(`/analytics/reports/monthly?year=${year}&month=${month}`);
        return response.data;
    },

    // Export report
    exportReport: async (reportType, format = 'pdf', params = {}) => {
        const queryParams = new URLSearchParams({ format, ...params }).toString();
        const response = await api.get(`/analytics/reports/export/${reportType}?${queryParams}`, {
            responseType: 'blob'
        });
        return response.data;
    }
};

export default analyticsService;