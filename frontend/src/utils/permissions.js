// Role-based permissions for the hospital system

export const ROLES = {
    ADMIN: 'admin',
    DOCTOR: 'doctor',
    NURSE: 'nurse',
    LAB_TECH: 'lab_tech',
    PHARMACIST: 'pharmacist',
    BILLER: 'biller',
    RADIOLOGIST: 'radiologist',
    TRIAGE: 'triage'
};

export const PERMISSIONS = {
    // Patient management
    VIEW_PATIENTS: ['admin', 'doctor', 'nurse', 'lab_tech', 'pharmacist', 'biller', 'radiologist', 'triage'],
    REGISTER_PATIENT: ['admin', 'nurse', 'triage'],
    EDIT_PATIENT: ['admin', 'doctor', 'nurse'],
    DELETE_PATIENT: ['admin'],
    
    // Queue management
    VIEW_QUEUE: ['admin', 'doctor', 'nurse', 'triage'],
    CALL_NEXT_PATIENT: ['admin', 'nurse'],
    COMPLETE_APPOINTMENT: ['admin', 'doctor', 'nurse'],
    BYPASS_QUEUE: ['admin', 'doctor'],
    
    // Triage
    PERFORM_TRIAGE: ['admin', 'nurse', 'triage'],
    VIEW_TRIAGE_RESULTS: ['admin', 'doctor', 'nurse', 'triage'],
    
    // Clinical
    VIEW_MEDICAL_RECORDS: ['admin', 'doctor', 'nurse'],
    EDIT_MEDICAL_RECORDS: ['admin', 'doctor'],
    CREATE_PRESCRIPTION: ['admin', 'doctor'],
    VIEW_PRESCRIPTIONS: ['admin', 'doctor', 'pharmacist', 'nurse'],
    
    // Laboratory
    ORDER_LAB_TESTS: ['admin', 'doctor'],
    VIEW_LAB_RESULTS: ['admin', 'doctor', 'lab_tech', 'nurse'],
    ENTER_LAB_RESULTS: ['admin', 'lab_tech'],
    
    // Pharmacy
    VIEW_PHARMACY_INVENTORY: ['admin', 'pharmacist'],
    ADD_PHARMACY_STOCK: ['admin', 'pharmacist'],
    DISPENSE_MEDICATION: ['admin', 'pharmacist'],
    
    // Radiology
    ORDER_IMAGING: ['admin', 'doctor'],
    VIEW_IMAGING_RESULTS: ['admin', 'doctor', 'radiologist'],
    UPLOAD_IMAGING: ['admin', 'radiologist'],
    
    // Maternal Health
    VIEW_PREGNANCIES: ['admin', 'doctor', 'nurse'],
    REGISTER_PREGNANCY: ['admin', 'nurse'],
    RECORD_ANC_VISIT: ['admin', 'doctor', 'nurse'],
    VIEW_CHILDREN: ['admin', 'doctor', 'nurse'],
    REGISTER_CHILD: ['admin', 'nurse'],
    
    // Vaccinations
    VIEW_VACCINATION_SCHEDULE: ['admin', 'doctor', 'nurse'],
    ADMINISTER_VACCINE: ['admin', 'nurse'],
    SEND_VACCINE_REMINDER: ['admin', 'nurse'],
    
    // Appointments
    VIEW_APPOINTMENTS: ['admin', 'doctor', 'nurse', 'biller', 'triage'],
    BOOK_APPOINTMENT: ['admin', 'nurse', 'triage'],
    CANCEL_APPOINTMENT: ['admin', 'doctor', 'nurse'],
    CONFIRM_APPOINTMENT: ['admin', 'doctor'],
    
    // Billing
    VIEW_INVOICES: ['admin', 'biller'],
    CREATE_INVOICE: ['admin', 'biller'],
    PROCESS_PAYMENT: ['admin', 'biller'],
    
    // Analytics & Reports
    VIEW_ANALYTICS: ['admin', 'doctor'],
    GENERATE_REPORTS: ['admin'],
    EXPORT_DATA: ['admin'],
    
    // Security
    VIEW_AUDIT_LOGS: ['admin'],
    MANAGE_USERS: ['admin'],
    VIEW_SECURITY_SETTINGS: ['admin'],
    EDIT_SECURITY_SETTINGS: ['admin'],
    
    // System
    VIEW_SYSTEM_SETTINGS: ['admin'],
    EDIT_SYSTEM_SETTINGS: ['admin'],
    VIEW_MAINTENANCE: ['admin'],
    PERFORM_MAINTENANCE: ['admin']
};

export const hasPermission = (userRole, permission) => {
    if (!userRole) return false;
    if (userRole === ROLES.ADMIN) return true;
    
    const allowedRoles = PERMISSIONS[permission];
    if (!allowedRoles) return false;
    
    return allowedRoles.includes(userRole);
};

export const can = (userRole, action, resource) => {
    const permission = `${action}_${resource}`.toUpperCase();
    return hasPermission(userRole, permission);
};

export const getAccessibleTabs = (userRole) => {
    const allTabs = [
        { id: 'dashboard', name: 'Dashboard', icon: '📊', permission: 'VIEW_PATIENTS' },
        { id: 'register', name: 'Register Patient', icon: '📝', permission: 'REGISTER_PATIENT' },
        { id: 'queue', name: 'Queue Management', icon: '⏳', permission: 'VIEW_QUEUE' },
        { id: 'maternal', name: 'Maternal Health', icon: '👶', permission: 'VIEW_PREGNANCIES' },
        { id: 'vaccinations', name: 'Vaccinations', icon: '💉', permission: 'VIEW_VACCINATION_SCHEDULE' },
        { id: 'appointments', name: 'Appointments', icon: '📅', permission: 'VIEW_APPOINTMENTS' },
        { id: 'analytics', name: 'Analytics', icon: '📊', permission: 'VIEW_ANALYTICS' },
        { id: 'lab', name: 'Lab Results', icon: '🔬', permission: 'VIEW_LAB_RESULTS' },
        { id: 'pharmacy', name: 'Pharmacy', icon: '💊', permission: 'VIEW_PHARMACY_INVENTORY' },
        { id: 'billing', name: 'Billing', icon: '💰', permission: 'VIEW_INVOICES' },
        { id: 'security', name: 'Security', icon: '🔒', permission: 'VIEW_SECURITY_SETTINGS' },
        { id: 'reports', name: 'Reports', icon: '📄', permission: 'GENERATE_REPORTS' }
    ];
    
    return allTabs.filter(tab => hasPermission(userRole, tab.permission));
};

export default { ROLES, PERMISSIONS, hasPermission, can, getAccessibleTabs };