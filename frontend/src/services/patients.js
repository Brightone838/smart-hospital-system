import api from './api';

export const patientsService = {
    // Register a new patient
    register: async (patientData) => {
        const response = await api.post('/patients/register', patientData);
        return response.data;
    },

    // Get patient by ID
    getById: async (id) => {
        const response = await api.get(`/patients/${id}`);
        return response.data;
    },

    // Search patient by phone
    searchByPhone: async (phone) => {
        const response = await api.get(`/patients/search/by-phone/${phone}`);
        return response.data;
    },

    // Search patient by MRN
    searchByMRN: async (mrn) => {
        const response = await api.get(`/patients/search/by-mrn/${mrn}`);
        return response.data;
    },

    // Get all patients (with pagination)
    getAll: async (page = 1, limit = 20) => {
        const response = await api.get(`/patients?page=${page}&limit=${limit}`);
        return response.data;
    },

    // Update patient information
    update: async (id, patientData) => {
        const response = await api.put(`/patients/${id}`, patientData);
        return response.data;
    },

    // Delete patient (admin only)
    delete: async (id) => {
        const response = await api.delete(`/patients/${id}`);
        return response.data;
    },

    // Run AI triage for patient
    triage: async (id, symptoms) => {
        const response = await api.post(`/patients/${id}/triage`, { symptoms });
        return response.data;
    },

    // Get patient medical history
    getMedicalHistory: async (id) => {
        const response = await api.get(`/patients/${id}/medical-history`);
        return response.data;
    },

    // Add medical record
    addMedicalRecord: async (id, recordData) => {
        const response = await api.post(`/patients/${id}/medical-records`, recordData);
        return response.data;
    },

    // Get patient vital signs
    getVitalSigns: async (id) => {
        const response = await api.get(`/patients/${id}/vital-signs`);
        return response.data;
    },

    // Add vital signs
    addVitalSigns: async (id, vitalData) => {
        const response = await api.post(`/patients/${id}/vital-signs`, vitalData);
        return response.data;
    }
};

export default patientsService;