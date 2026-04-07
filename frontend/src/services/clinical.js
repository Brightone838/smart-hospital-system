import api from './api';

export const clinicalService = {
    // ==================== LABORATORY ====================
    
    // Create lab order
    createLabOrder: async (orderData) => {
        const response = await api.post('/clinical/lab/orders', orderData);
        return response.data;
    },

    // Get all lab orders
    getLabOrders: async (filters = {}) => {
        const params = new URLSearchParams(filters).toString();
        const response = await api.get(`/clinical/lab/orders?${params}`);
        return response.data;
    },

    // Get lab order by ID
    getLabOrder: async (id) => {
        const response = await api.get(`/clinical/lab/orders/${id}`);
        return response.data;
    },

    // Add lab results
    addLabResults: async (orderId, results) => {
        const response = await api.put(`/clinical/lab/orders/${orderId}/results`, results);
        return response.data;
    },

    // ==================== PHARMACY ====================
    
    // Create prescription
    createPrescription: async (prescriptionData) => {
        const response = await api.post('/clinical/pharmacy/prescriptions', prescriptionData);
        return response.data;
    },

    // Get all prescriptions
    getPrescriptions: async (filters = {}) => {
        const params = new URLSearchParams(filters).toString();
        const response = await api.get(`/clinical/pharmacy/prescriptions?${params}`);
        return response.data;
    },

    // Get prescription by ID
    getPrescription: async (id) => {
        const response = await api.get(`/clinical/pharmacy/prescriptions/${id}`);
        return response.data;
    },

    // Dispense medication
    dispenseMedication: async (prescriptionId) => {
        const response = await api.post(`/clinical/pharmacy/prescriptions/${prescriptionId}/dispense`);
        return response.data;
    },

    // ==================== INVENTORY ====================
    
    // Add medication stock
    addStock: async (stockData) => {
        const response = await api.post('/clinical/pharmacy/inventory', stockData);
        return response.data;
    },

    // Get inventory
    getInventory: async (medicationName = null) => {
        const url = medicationName 
            ? `/clinical/pharmacy/inventory?medication_name=${encodeURIComponent(medicationName)}`
            : '/clinical/pharmacy/inventory';
        const response = await api.get(url);
        return response.data;
    },

    // Get inventory alerts
    getInventoryAlerts: async () => {
        const response = await api.get('/clinical/pharmacy/inventory/alerts');
        return response.data;
    },

    // ==================== BILLING ====================
    
    // Create invoice
    createInvoice: async (invoiceData) => {
        const response = await api.post('/clinical/billing/invoices', invoiceData);
        return response.data;
    },

    // Get invoices
    getInvoices: async (filters = {}) => {
        const params = new URLSearchParams(filters).toString();
        const response = await api.get(`/clinical/billing/invoices?${params}`);
        return response.data;
    },

    // Pay invoice
    payInvoice: async (invoiceId, paymentMethod) => {
        const response = await api.post(`/clinical/billing/invoices/${invoiceId}/pay?payment_method=${paymentMethod}`);
        return response.data;
    }
};

export default clinicalService;