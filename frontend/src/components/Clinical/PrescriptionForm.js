import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const PrescriptionForm = ({ patientId, token, onSuccess, onCancel }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        medication_name: '',
        dosage: '',
        frequency: '',
        duration_days: '',
        quantity: '',
        instructions: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/prescriptions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: patientId,
                    ...formData,
                    duration_days: parseInt(formData.duration_days),
                    quantity: parseInt(formData.quantity),
                    prescribed_by: 1
                })
            });
            if (response.ok) {
                onSuccess && onSuccess();
                setFormData({
                    medication_name: '',
                    dosage: '',
                    frequency: '',
                    duration_days: '',
                    quantity: '',
                    instructions: ''
                });
            }
        } catch (error) {
            console.error('Error saving prescription:', error);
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
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px'
        },
        formGroup: {
            display: 'flex',
            flexDirection: 'column'
        },
        fullWidth: {
            gridColumn: '1 / -1'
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
            gridColumn: '1 / -1',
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
                {t(language, 'new_prescription') || 'New Prescription'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'medication_name') || 'Medication Name'} *</label>
                    <input
                        type="text"
                        style={styles.input}
                        value={formData.medication_name}
                        onChange={(e) => setFormData({...formData, medication_name: e.target.value})}
                        placeholder={t(language, 'enter_medication') || 'e.g., Paracetamol 500mg'}
                        required
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'dosage') || 'Dosage'} *</label>
                    <input
                        type="text"
                        style={styles.input}
                        value={formData.dosage}
                        onChange={(e) => setFormData({...formData, dosage: e.target.value})}
                        placeholder={t(language, 'enter_dosage') || 'e.g., 1 tablet'}
                        required
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'frequency') || 'Frequency'} *</label>
                    <input
                        type="text"
                        style={styles.input}
                        value={formData.frequency}
                        onChange={(e) => setFormData({...formData, frequency: e.target.value})}
                        placeholder={t(language, 'enter_frequency') || 'e.g., Every 8 hours'}
                        required
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'duration_days') || 'Duration (days)'} *</label>
                    <input
                        type="number"
                        style={styles.input}
                        value={formData.duration_days}
                        onChange={(e) => setFormData({...formData, duration_days: e.target.value})}
                        placeholder="5"
                        required
                    />
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'quantity') || 'Quantity'} *</label>
                    <input
                        type="number"
                        style={styles.input}
                        value={formData.quantity}
                        onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                        placeholder="30"
                        required
                    />
                </div>
                <div style={{ ...styles.formGroup, ...styles.fullWidth }}>
                    <label style={styles.label}>{t(language, 'instructions') || 'Instructions'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.instructions}
                        onChange={(e) => setFormData({...formData, instructions: e.target.value})}
                        placeholder={t(language, 'enter_instructions') || 'Take with food, after meals, etc.'}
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
                        {isLoading ? t(language, 'saving') || 'Saving...' : t(language, 'create_prescription') || 'Create Prescription'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default PrescriptionForm;