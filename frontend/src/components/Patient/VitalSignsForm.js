import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const VitalSignsForm = ({ patientId, token, onSuccess }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        temperature: '',
        heart_rate: '',
        respiratory_rate: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        oxygen_saturation: '',
        weight: '',
        height: '',
        notes: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/${patientId}/vital-signs`, {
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
                    temperature: '',
                    heart_rate: '',
                    respiratory_rate: '',
                    blood_pressure_systolic: '',
                    blood_pressure_diastolic: '',
                    oxygen_saturation: '',
                    weight: '',
                    height: '',
                    notes: ''
                });
            }
        } catch (error) {
            console.error('Error saving vital signs:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        form: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            background: 'var(--bg-secondary)',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px'
        },
        formGroup: {
            display: 'flex',
            flexDirection: 'column'
        },
        label: {
            fontSize: '12px',
            fontWeight: '500',
            color: 'var(--text-secondary)',
            marginBottom: '4px',
            textTransform: 'uppercase'
        },
        input: {
            padding: '8px 12px',
            border: '1px solid var(--border-light)',
            borderRadius: '6px',
            fontSize: '14px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        button: {
            gridColumn: 'span 2',
            padding: '10px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            marginTop: '8px'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        }
    };

    return (
        <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'temperature') || 'Temperature (°C)'}</label>
                <input
                    type="number"
                    step="0.1"
                    style={styles.input}
                    value={formData.temperature}
                    onChange={(e) => setFormData({...formData, temperature: e.target.value})}
                    placeholder="36.5"
                />
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'heart_rate') || 'Heart Rate (bpm)'}</label>
                <input
                    type="number"
                    style={styles.input}
                    value={formData.heart_rate}
                    onChange={(e) => setFormData({...formData, heart_rate: e.target.value})}
                    placeholder="72"
                />
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'respiratory_rate') || 'Respiratory Rate'}</label>
                <input
                    type="number"
                    style={styles.input}
                    value={formData.respiratory_rate}
                    onChange={(e) => setFormData({...formData, respiratory_rate: e.target.value})}
                    placeholder="16"
                />
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'blood_pressure') || 'Blood Pressure'}</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                        type="number"
                        style={{ ...styles.input, width: '50%' }}
                        placeholder="Systolic"
                        value={formData.blood_pressure_systolic}
                        onChange={(e) => setFormData({...formData, blood_pressure_systolic: e.target.value})}
                    />
                    <input
                        type="number"
                        style={{ ...styles.input, width: '50%' }}
                        placeholder="Diastolic"
                        value={formData.blood_pressure_diastolic}
                        onChange={(e) => setFormData({...formData, blood_pressure_diastolic: e.target.value})}
                    />
                </div>
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'oxygen_saturation') || 'O2 Saturation (%)'}</label>
                <input
                    type="number"
                    style={styles.input}
                    value={formData.oxygen_saturation}
                    onChange={(e) => setFormData({...formData, oxygen_saturation: e.target.value})}
                    placeholder="98"
                />
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'weight') || 'Weight (kg)'}</label>
                <input
                    type="number"
                    step="0.1"
                    style={styles.input}
                    value={formData.weight}
                    onChange={(e) => setFormData({...formData, weight: e.target.value})}
                    placeholder="70"
                />
            </div>
            <div style={styles.formGroup}>
                <label style={styles.label}>{t(language, 'height') || 'Height (cm)'}</label>
                <input
                    type="number"
                    step="0.1"
                    style={styles.input}
                    value={formData.height}
                    onChange={(e) => setFormData({...formData, height: e.target.value})}
                    placeholder="170"
                />
            </div>
            <div style={{ ...styles.formGroup, gridColumn: 'span 2' }}>
                <label style={styles.label}>{t(language, 'notes') || 'Notes'}</label>
                <textarea
                    style={{ ...styles.input, minHeight: '60px' }}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder={t(language, 'additional_notes') || 'Additional notes...'}
                />
            </div>
            <button 
                type="submit" 
                style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                disabled={isLoading}
            >
                {isLoading ? t(language, 'saving') || 'Saving...' : t(language, 'save_vital_signs') || 'Save Vital Signs'}
            </button>
        </form>
    );
};

export default VitalSignsForm;