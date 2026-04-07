// Validation utilities for forms and data

export const validators = {
    // Phone number validation (Kenyan format)
    isPhoneValid: (phone) => {
        const kenyanPhoneRegex = /^(254|0)?[7-9][0-9]{8}$/;
        return kenyanPhoneRegex.test(phone);
    },

    // Email validation
    isEmailValid: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // MRN validation (format: MRN-YYYYMMDD-XXXXXX)
    isMRNValid: (mrn) => {
        const mrnRegex = /^MRN-\d{8}-[A-F0-9]{8}$/;
        return mrnRegex.test(mrn);
    },

    // ID Number validation (Kenyan ID - 8 digits)
    isIDNumberValid: (idNumber) => {
        const idRegex = /^\d{8}$/;
        return idRegex.test(idNumber);
    },

    // Date validation
    isDateValid: (date) => {
        const d = new Date(date);
        return d instanceof Date && !isNaN(d);
    },

    // Date not in future
    isNotFutureDate: (date) => {
        const inputDate = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return inputDate <= today;
    },

    // Age calculation from date of birth
    calculateAge: (dob) => {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    },

    // Pregnancy week validation (0-42)
    isPregnancyWeekValid: (week) => {
        return week >= 0 && week <= 42;
    },

    // Blood pressure validation
    isBloodPressureValid: (systolic, diastolic) => {
        return systolic >= 60 && systolic <= 250 && diastolic >= 40 && diastolic <= 150;
    },

    // Heart rate validation
    isHeartRateValid: (heartRate) => {
        return heartRate >= 40 && heartRate <= 200;
    },

    // Temperature validation (Celsius)
    isTemperatureValid: (temp) => {
        return temp >= 35 && temp <= 42;
    },

    // Weight validation (kg)
    isWeightValid: (weight) => {
        return weight >= 0.5 && weight <= 300;
    },

    // Height validation (cm)
    isHeightValid: (height) => {
        return height >= 20 && height <= 250;
    },

    // Required field validation
    isRequired: (value) => {
        if (value === undefined || value === null) return false;
        if (typeof value === 'string') return value.trim().length > 0;
        if (typeof value === 'number') return true;
        if (Array.isArray(value)) return value.length > 0;
        return !!value;
    },

    // Min length validation
    minLength: (value, min) => {
        if (!value) return false;
        return value.toString().length >= min;
    },

    // Max length validation
    maxLength: (value, max) => {
        if (!value) return true;
        return value.toString().length <= max;
    },

    // Range validation
    isInRange: (value, min, max) => {
        const num = Number(value);
        return !isNaN(num) && num >= min && num <= max;
    },

    // Positive number validation
    isPositiveNumber: (value) => {
        const num = Number(value);
        return !isNaN(num) && num > 0;
    },

    // Integer validation
    isInteger: (value) => {
        const num = Number(value);
        return !isNaN(num) && Number.isInteger(num);
    },

    // Decimal validation (2 decimal places)
    isDecimalWithTwoPlaces: (value) => {
        const decimalRegex = /^\d+(\.\d{1,2})?$/;
        return decimalRegex.test(value);
    },

    // Password strength validation
    isPasswordStrong: (password) => {
        const minLength = password.length >= 8;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumber = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
        
        return {
            isValid: minLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar,
            checks: {
                minLength,
                hasUpperCase,
                hasLowerCase,
                hasNumber,
                hasSpecialChar
            }
        };
    },

    // Validate entire form
    validateForm: (data, rules) => {
        const errors = {};
        let isValid = true;

        for (const [field, fieldRules] of Object.entries(rules)) {
            const value = data[field];
            
            for (const rule of fieldRules) {
                const { type, message, params } = rule;
                
                switch (type) {
                    case 'required':
                        if (!validators.isRequired(value)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'minLength':
                        if (!validators.minLength(value, params)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'maxLength':
                        if (!validators.maxLength(value, params)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'email':
                        if (value && !validators.isEmailValid(value)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'phone':
                        if (value && !validators.isPhoneValid(value)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'range':
                        if (value && !validators.isInRange(value, params.min, params.max)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                    case 'positive':
                        if (value && !validators.isPositiveNumber(value)) {
                            errors[field] = message;
                            isValid = false;
                        }
                        break;
                }
            }
        }

        return { isValid, errors };
    }
};

export default validators;