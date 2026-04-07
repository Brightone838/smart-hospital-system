import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const LanguageSelector = () => {
    const { language, toggleLanguage, isEnglish, isSwahili } = useLanguage();

    const styles = {
        container: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '20px',
            padding: '4px',
            marginRight: '10px'
        },
        button: {
            padding: '6px 12px',
            border: 'none',
            borderRadius: '16px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '500',
            transition: 'all 0.3s ease'
        },
        active: {
            background: 'white',
            color: '#0ea5e9'
        },
        inactive: {
            background: 'transparent',
            color: 'white'
        }
    };

    return (
        <div style={styles.container}>
            <button
                onClick={() => isSwahili && toggleLanguage()}
                style={{
                    ...styles.button,
                    ...(isEnglish ? styles.active : styles.inactive)
                }}
            >
                EN
            </button>
            <button
                onClick={() => isEnglish && toggleLanguage()}
                style={{
                    ...styles.button,
                    ...(isSwahili ? styles.active : styles.inactive)
                }}
            >
                SW
            </button>
        </div>
    );
};

export default LanguageSelector;