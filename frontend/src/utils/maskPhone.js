// Phone number masking utilities

export const maskPhone = (phone) => {
    if (!phone) return '';
    
    // Convert to string
    let phoneStr = phone.toString();
    
    // Remove any non-digit characters
    phoneStr = phoneStr.replace(/\D/g, '');
    
    // Handle Kenyan format (254XXXXXXXXX)
    if (phoneStr.startsWith('254')) {
        const prefix = phoneStr.substring(0, 3);
        const middle = phoneStr.substring(3, 6);
        const end = phoneStr.substring(6);
        return `${prefix} ${middle} ${end}`;
    }
    
    // Handle local format (07XXXXXXXX)
    if (phoneStr.startsWith('0') && phoneStr.length === 10) {
        const prefix = phoneStr.substring(0, 3);
        const middle = phoneStr.substring(3, 6);
        const end = phoneStr.substring(6);
        return `${prefix} ${middle} ${end}`;
    }
    
    // General masking (show first 3 and last 4 digits)
    if (phoneStr.length > 7) {
        const start = phoneStr.substring(0, 3);
        const end = phoneStr.substring(phoneStr.length - 4);
        return `${start}****${end}`;
    }
    
    return phoneStr;
};

export const unmaskPhone = (maskedPhone) => {
    if (!maskedPhone) return '';
    
    // Remove all non-digit characters
    return maskedPhone.replace(/\D/g, '');
};

export const formatPhoneForDisplay = (phone) => {
    if (!phone) return '';
    
    let phoneStr = phone.toString().replace(/\D/g, '');
    
    if (phoneStr.startsWith('254')) {
        return `+${phoneStr}`;
    }
    
    if (phoneStr.startsWith('0')) {
        return phoneStr;
    }
    
    if (phoneStr.length === 9) {
        return `0${phoneStr}`;
    }
    
    return phoneStr;
};

export const formatPhoneForAPI = (phone) => {
    if (!phone) return '';
    
    let phoneStr = phone.toString().replace(/\D/g, '');
    
    // Remove leading 0 if present
    if (phoneStr.startsWith('0') && phoneStr.length === 10) {
        phoneStr = '254' + phoneStr.substring(1);
    }
    
    // Add 254 if missing and length is 9
    if (phoneStr.length === 9) {
        phoneStr = '254' + phoneStr;
    }
    
    return phoneStr;
};

export const validatePhone = (phone) => {
    const cleaned = phone.toString().replace(/\D/g, '');
    
    // Kenyan phone validation
    // Format: 254XXXXXXXXX (12 digits) or 07XXXXXXXX (10 digits) or 7XXXXXXXX (9 digits)
    if (cleaned.length === 12 && cleaned.startsWith('254')) {
        return true;
    }
    if (cleaned.length === 10 && cleaned.startsWith('07')) {
        return true;
    }
    if (cleaned.length === 9 && cleaned.startsWith('7')) {
        return true;
    }
    
    return false;
};

export const getPhoneCountryCode = (phone) => {
    const cleaned = phone.toString().replace(/\D/g, '');
    
    if (cleaned.startsWith('254')) {
        return 'KE';
    }
    if (cleaned.startsWith('0') || cleaned.startsWith('7')) {
        return 'KE';
    }
    
    return 'Unknown';
};

export default {
    maskPhone,
    unmaskPhone,
    formatPhoneForDisplay,
    formatPhoneForAPI,
    validatePhone,
    getPhoneCountryCode
};