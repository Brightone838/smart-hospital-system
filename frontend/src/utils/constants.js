// Application constants

export const API_URL = 'http://localhost:8080';

export const APP_NAME = 'Smart Hospital System';
export const APP_VERSION = '2.0.0';

// Patient priorities
export const PATIENT_PRIORITIES = {
    EMERGENCY: 'emergency',
    URGENT: 'urgent',
    NORMAL: 'normal'
};

export const PRIORITY_COLORS = {
    emergency: '#ef4444',
    urgent: '#f59e0b',
    normal: '#10b981'
};

export const PRIORITY_LABELS = {
    emergency: 'Emergency',
    urgent: 'Urgent',
    normal: 'Normal'
};

// Appointment status
export const APPOINTMENT_STATUS = {
    SCHEDULED: 'scheduled',
    CONFIRMED: 'confirmed',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    NO_SHOW: 'no_show'
};

export const APPOINTMENT_STATUS_COLORS = {
    scheduled: '#f59e0b',
    confirmed: '#0ea5e9',
    completed: '#10b981',
    cancelled: '#ef4444',
    no_show: '#64748b'
};

// Queue status
export const QUEUE_STATUS = {
    WAITING: 'waiting',
    CALLED: 'called',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};

// User roles
export const USER_ROLES = {
    ADMIN: 'admin',
    DOCTOR: 'doctor',
    NURSE: 'nurse',
    LAB_TECH: 'lab_tech',
    PHARMACIST: 'pharmacist',
    BILLER: 'biller',
    RADIOLOGIST: 'radiologist',
    TRIAGE: 'triage'
};

// Department options
export const DEPARTMENTS = [
    { value: 'General', label: 'General' },
    { value: 'ANC', label: 'ANC (Antenatal Care)' },
    { value: 'Vaccination', label: 'Vaccination' },
    { value: 'Lab', label: 'Laboratory' },
    { value: 'Radiology', label: 'Radiology' },
    { value: 'Pharmacy', label: 'Pharmacy' },
    { value: 'Emergency', label: 'Emergency' },
    { value: 'Pediatrics', label: 'Pediatrics' },
    { value: 'Maternity', label: 'Maternity' }
];

// Appointment types
export const APPOINTMENT_TYPES = [
    { value: 'Checkup', label: 'Checkup' },
    { value: 'Follow-up', label: 'Follow-up' },
    { value: 'Consultation', label: 'Consultation' },
    { value: 'Emergency', label: 'Emergency' },
    { value: 'Vaccination', label: 'Vaccination' },
    { value: 'ANC Visit', label: 'ANC Visit' },
    { value: 'Lab Test', label: 'Lab Test' },
    { value: 'Imaging', label: 'Imaging' }
];

// Test categories
export const TEST_CATEGORIES = [
    { value: 'Blood', label: 'Blood Test' },
    { value: 'Urine', label: 'Urine Test' },
    { value: 'Imaging', label: 'Imaging (X-ray, MRI, CT)' },
    { value: 'Microbiology', label: 'Microbiology' },
    { value: 'Pathology', label: 'Pathology' },
    { value: 'Cardiology', label: 'Cardiology' }
];

// Blood types
export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Genders
export const GENDERS = ['Male', 'Female'];

// Languages
export const LANGUAGES = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'sw', name: 'Kiswahili', flag: '🇰🇪' }
];

// Date formats
export const DATE_FORMATS = {
    DISPLAY: 'MMM dd, yyyy',
    DISPLAY_WITH_TIME: 'MMM dd, yyyy HH:mm',
    API: 'yyyy-MM-dd',
    API_WITH_TIME: "yyyy-MM-dd'T'HH:mm:ss",
    TIME: 'HH:mm'
};

// Pagination defaults
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    LIMIT_OPTIONS: [10, 20, 50, 100]
};

// Local storage keys
export const STORAGE_KEYS = {
    TOKEN: 'access_token',
    USER: 'user',
    LANGUAGE: 'hospital_language',
    THEME: 'hospital_theme',
    OFFLINE_QUEUE: 'offline_actions'
};

// WebSocket events
export const WS_EVENTS = {
    CONNECTED: 'connected',
    DISCONNECTED: 'disconnected',
    PATIENT_CALLED: 'patient_called',
    QUEUE_UPDATED: 'queue_updated',
    EMERGENCY_ALERT: 'emergency_alert',
    NEW_PATIENT: 'new_patient',
    APPOINTMENT_REMINDER: 'appointment_reminder'
};

// Message types
export const MESSAGE_TYPES = {
    SUCCESS: 'success',
    ERROR: 'error',
    INFO: 'info',
    WARNING: 'warning'
};

// Chart colors
export const CHART_COLORS = {
    primary: '#0ea5e9',
    secondary: '#3b82f6',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#0ea5e9',
    dark: '#1e293b',
    light: '#f1f5f9'
};

// Default time slots for appointments
export const DEFAULT_TIME_SLOTS = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30'
];

// Weekdays
export const WEEKDAYS = [
    { value: 0, name: 'Monday' },
    { value: 1, name: 'Tuesday' },
    { value: 2, name: 'Wednesday' },
    { value: 3, name: 'Thursday' },
    { value: 4, name: 'Friday' },
    { value: 5, name: 'Saturday' },
    { value: 6, name: 'Sunday' }
];

export default {
    API_URL,
    APP_NAME,
    APP_VERSION,
    PATIENT_PRIORITIES,
    PRIORITY_COLORS,
    APPOINTMENT_STATUS,
    QUEUE_STATUS,
    USER_ROLES,
    DEPARTMENTS,
    APPOINTMENT_TYPES,
    TEST_CATEGORIES,
    BLOOD_TYPES,
    GENDERS,
    LANGUAGES,
    DATE_FORMATS,
    PAGINATION,
    STORAGE_KEYS,
    WS_EVENTS,
    MESSAGE_TYPES,
    CHART_COLORS,
    DEFAULT_TIME_SLOTS,
    WEEKDAYS
};