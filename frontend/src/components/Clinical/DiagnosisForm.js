import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const DiagnosisForm = ({ patientId, token, onSuccess, onCancel }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        diagnosis: '',
        symptoms: '',
        treatment: '',
        prescription: '',
        notes: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/${patientId}/medical-records`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            if (response.ok) {
                onSuccess && onSuccess();
                setFormData({
                    diagnosis: '',
                    symptoms: '',
                    treatment: '',
                    prescription: '',
                    notes: ''
                });
            }
        } catch (error) {
            console.error('Error saving diagnosis:', error);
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
                {t(language, 'add_diagnosis') || 'Add Diagnosis'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'diagnosis') || 'Diagnosis'} *</label>
                    <input
                        type="text"
                        style={styles.input}
                        value={formData.diagnosis}
                        onChange={(e) => setFormData({...formData, diagnosis: e.target.value})}
                        placeholder={t(language, 'enter_diagnosis') || 'Enter diagnosis...'}
                        required
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'symptoms') || 'Symptoms'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.symptoms}
                        onChange={(e) => setFormData({...formData, symptoms: e.target.value})}
                        placeholder={t(language, 'enter_symptoms') || 'Enter symptoms...'}
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'treatment') || 'Treatment'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.treatment}
                        onChange={(e) => setFormData({...formData, treatment: e.target.value})}
                        placeholder={t(language, 'enter_treatment') || 'Enter treatment plan...'}
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'prescription') || 'Prescription'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.prescription}
                        onChange={(e) => setFormData({...formData, prescription: e.target.value})}
                        placeholder={t(language, 'enter_prescription') || 'Enter prescription...'}
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'notes') || 'Notes'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.notes}
                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                        placeholder={t(language, 'additional_notes') || 'Additional notes...'}
                    />
                </div>
                <div style={styles.buttonGroup}>
                    {onCancel && (
                        <button 
                            type="button" 
                            style={styles.cancelButton}
                            onClick={onCancel}
                        >
                            {t(language, 'cancel') || 'Cancel'}
                        </button>
                    )}
                    <button 
                        type="submit" 
                        style={{ ...styles.submitButton, ...(isLoading ? styles.buttonDisabled : {}) }}
                        disabled={isLoading}
                    >
                        {isLoading ? t(language, 'saving') || 'Saving...' : t(language, 'save_diagnosis') || 'Save Diagnosis'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default DiagnosisForm;