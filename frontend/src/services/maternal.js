import api from './api';

export const maternalService = {
    // ==================== PREGNANCY ====================
    
    // Register a new pregnancy
    registerPregnancy: async (pregnancyData) => {
        const response = await api.post('/maternal/pregnancy/register', pregnancyData);
        return response.data;
    },

    // Get pregnancy by ID
    getPregnancy: async (id) => {
        const response = await api.get(`/maternal/pregnancy/${id}`);
        return response.data;
    },

    // Get all pregnancies for a patient
    getPatientPregnancies: async (patientId) => {
        const response = await api.get(`/maternal/pregnancies/patient/${patientId}`);
        return response.data;
    },

    // Update pregnancy
    updatePregnancy: async (id, pregnancyData) => {
        const response = await api.put(`/maternal/pregnancy/${id}`, pregnancyData);
        return response.data;
    },

    // ==================== ANC VISITS ====================
    
    // Record ANC visit
    recordANCVisit: async (visitData) => {
        const response = await api.post('/maternal/anc/visit', visitData);
        return response.data;
    },

    // Get ANC visits for a pregnancy
    getANCVisits: async (pregnancyId) => {
        const response = await api.get(`/maternal/anc/visits/${pregnancyId}`);
        return response.data;
    },

    // Get next scheduled ANC visit
    getNextANCVisit: async (pregnancyId) => {
        const response = await api.get(`/maternal/anc/next/${pregnancyId}`);
        return response.data;
    },

    // ==================== CHILDBIRTH ====================
    
    // Record childbirth
    recordChildbirth: async (childbirthData) => {
        const response = await api.post('/maternal/childbirth/record', childbirthData);
        return response.data;
    },

    // Get childbirth record
    getChildbirth: async (pregnancyId) => {
        const response = await api.get(`/maternal/childbirth/${pregnancyId}`);
        return response.data;
    },

    // ==================== CHILD REGISTRY ====================
    
    // Register a child
    registerChild: async (childData) => {
        const response = await api.post('/maternal/child/register', childData);
        return response.data;
    },

    // Get child by ID
    getChild: async (id) => {
        const response = await api.get(`/maternal/child/${id}`);
        return response.data;
    },

    // Get children by mother ID
    getChildrenByMother: async (motherId) => {
        const response = await api.get(`/maternal/children/mother/${motherId}`);
        return response.data;
    },

    // Update child information
    updateChild: async (id, childData) => {
        const response = await api.put(`/maternal/child/${id}`, childData);
        return response.data;
    },

    // ==================== GROWTH MONITORING ====================
    
    // Record growth milestone
    recordGrowth: async (growthData) => {
        const response = await api.post('/maternal/growth/record', growthData);
        return response.data;
    },

    // Get growth records for a child
    getGrowthRecords: async (childId) => {
        const response = await api.get(`/maternal/growth/${childId}`);
        return response.data;
    },

    // Get growth chart data
    getGrowthChart: async (childId) => {
        const response = await api.get(`/maternal/growth/chart/${childId}`);
        return response.data;
    }
};

export default maternalService;