import React, { createContext, useState, useContext, useEffect } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};

export const LanguageProvider = ({ children }) => {
    // Load saved language from localStorage or default to 'en'
    const [language, setLanguage] = useState(() => {
        const saved = localStorage.getItem('hospital_language');
        return saved === 'sw' ? 'sw' : 'en';
    });

    // Save language preference to localStorage
    useEffect(() => {
        localStorage.setItem('hospital_language', language);
    }, [language]);

    // Toggle between English and Swahili
    const toggleLanguage = () => {
        setLanguage(prev => prev === 'en' ? 'sw' : 'en');
    };

    const value = {
        language,
        setLanguage,
        toggleLanguage,
        isSwahili: language === 'sw',
        isEnglish: language === 'en'
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
};