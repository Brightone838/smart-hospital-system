import api from './api';

export const reportsService = {
    // Generate patient report
    getPatientReport: async (startDate, endDate, format = 'pdf') => {
        const response = await api.get(`/reports/patients?start_date=${startDate}&end_date=${endDate}&format=${format}`, {
            responseType: 'blob'
        });
        return response.data;
    },

    // Generate queue report
    getQueueReport: async (date, format = 'pdf') => {
        const response = await api.get(`/reports/queue?date=${date}&format=${format}`, {
            responseType: 'blob'
        });
        return response.data;
    },

    // Generate financial report
    getFinancialReport: async (startDate, endDate, format = 'pdf') => {
        const response = await api.get(`/reports/financial?start_date=${startDate}&end_date=${endDate}&format=${format}`, {
            responseType: 'blob'
        });
        return response.data;
    },

    // Generate vaccination report
    getVaccinationReport: async (format = 'pdf') => {
        const response = await api.get(`/reports/vaccinations?format=${format}`, {
            responseType: 'blob'
        });
        return response.data;
    },

    // Generate maternal health report
    getMaternalReport: async (format = 'pdf') => {
        const response = await api.get(`/reports/maternal?format=${format}`, {
            responseType: 'blob'
        });
        return response.data;
    },

    // Download file from blob
    downloadBlob: (blob, filename) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
    }
};

export default reportsService;