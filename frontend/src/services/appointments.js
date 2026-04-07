import api from './api';

export const appointmentsService = {
    // Book a new appointment
    book: async (appointmentData) => {
        const response = await api.post('/appointments/book', appointmentData);
        return response.data;
    },

    // Get all appointments (with filters)
    getAll: async (filters = {}) => {
        const params = new URLSearchParams(filters).toString();
        const response = await api.get(`/appointments/?${params}`);
        return response.data;
    },

    // Get appointment by ID
    getById: async (id) => {
        const response = await api.get(`/appointments/${id}`);
        return response.data;
    },

    // Get upcoming appointments
    getUpcoming: async (days = 7) => {
        const response = await api.get(`/appointments/upcoming?days=${days}`);
        return response.data;
    },

    // Cancel appointment
    cancel: async (id, reason) => {
        const response = await api.put(`/appointments/${id}/cancel?reason=${encodeURIComponent(reason)}`);
        return response.data;
    },

    // Confirm appointment
    confirm: async (id) => {
        const response = await api.put(`/appointments/${id}/confirm`);
        return response.data;
    },

    // Complete appointment
    complete: async (id, notes) => {
        const response = await api.put(`/appointments/${id}/complete`, { notes });
        return response.data;
    },

    // ==================== DOCTOR SCHEDULES ====================
    
    // Create doctor schedule
    createSchedule: async (scheduleData) => {
        const response = await api.post('/appointments/schedules', scheduleData);
        return response.data;
    },

    // Get doctor schedule
    getDoctorSchedule: async (doctorId) => {
        const response = await api.get(`/appointments/schedules/doctor/${doctorId}`);
        return response.data;
    },

    // Get available time slots
    getAvailableSlots: async (doctorId, date) => {
        const response = await api.get(`/appointments/available-slots/${doctorId}?appointment_date=${date}`);
        return response.data;
    }
};

export default appointmentsService;