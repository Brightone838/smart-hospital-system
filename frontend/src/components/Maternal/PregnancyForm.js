import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const PregnancyForm = ({ patientId, token, onSuccess, onCancel }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        lmp: '',
        parity: 0,
        gravida: 1,
        is_high_risk: false,
        risk_factors: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/pregnancy/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: patientId,
                    ...formData,
                    parity: parseInt(formData.parity),
                    gravida: parseInt(formData.gravida)
                })
            });
            if (response.ok) {
                onSuccess && onSuccess();
                setFormData({
                    lmp: '',
                    parity: 0,
                    gravida: 1,
                    is_high_risk: false,
                    risk_factors: ''
                });
            }
        } catch (error) {
            console.error('Error registering pregnancy:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        title: {
            fontSize: '18px',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
        form: {
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
        },
        formGroup: {
            display: 'flex',
            flexDirection: 'column'
        },
        row: {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px'
        },
        label: {
            fontSize: '13px',
            fontWeight: '500',
            color: 'var(--text-secondary)',
            marginBottom: '6px'
        },
        input: {
            padding: '10px 12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        textarea: {
            padding: '10px 12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)',
            minHeight: '80px',
            resize: 'vertical'
        },
        checkbox: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer'
        },
        checkboxInput: {
            width: '18px',
            height: '18px',
            cursor: 'pointer'
        },
        buttonGroup: {
            display: 'flex',
            gap: '12px',
            justifyContent: 'flex-end',
            marginTop: '8px'
        },
        submitButton: {
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500'
        },
        cancelButton: {
            background: 'var(--gray-200)',
            color: 'var(--text-primary)',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        }
    };

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                👶 {t(language, 'register_pregnancy') || 'Register Pregnancy'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'last_menstrual_period') || 'Last Menstrual Period (LMP)'} *</label>
                    <input
                        type="date"
                        style={styles.input}
                        value={formData.lmp}
                        onChange={(e) => setFormData({...formData, lmp: e.target.value})}
                        required
                    />
                </div>
                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'parity') || 'Parity (Previous pregnancies)'}</label>
                        <input
                            type="number"
                            style={styles.input}
                            value={formData.parity}
                            onChange={(e) => setFormData({...formData, parity: e.target.value})}
                            min="0"
                        />
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'gravida') || 'Gravida (Total pregnancies)'}</label>
                        <input
                            type="number"
                            style={styles.input}
                            value={formData.gravida}
                            onChange={(e) => setFormData({...formData, gravida: e.target.value})}
                            min="1"
                        />
                    </div>
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.checkbox}>
                        <input
                            type="checkbox"
                            style={styles.checkboxInput}
                            checked={formData.is_high_risk}
                            onChange={(e) => setFormData({...formData, is_high_risk: e.target.checked})}
                        />
                        {t(language, 'high_risk_pregnancy') || 'High Risk Pregnancy'}
                    </label>
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'risk_factors') || 'Risk Factors'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.risk_factors}
                        onChange={(e) => setFormData({...formData, risk_factors: e.target.value})}
                        placeholder={t(language, 'enter_risk_factors') || 'e.g., hypertension, diabetes, previous C-section'}
                    />
                </div>
                <div style={styles.buttonGroup}>
                    {onCancel && (
                        <button type="button" style={styles.cancelButton} onClick={onCancel}>
                            {t(language, 'cancel') || 'Cancel'}
                        </button>
                    )}
                    <button 
                        type="submit" 
                        style={{ ...styles.submitButton, ...(isLoading ? styles.buttonDisabled : {}) }}
                        disabled={isLoading}
                    >
                        {isLoading ? t(language, 'registering') || 'Registering...' : t(language, 'register_pregnancy') || 'Register Pregnancy'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default PregnancyForm;