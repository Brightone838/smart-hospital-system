import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const ANCVisitForm = ({ pregnancyId, token, onSuccess, onCancel }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        visit_week: '',
        weight: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        fundal_height: '',
        fetal_heart_rate: '',
        notes: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/anc/visit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    pregnancy_id: pregnancyId,
                    ...formData,
                    visit_week: parseInt(formData.visit_week),
                    weight: formData.weight ? parseFloat(formData.weight) : null,
                    blood_pressure_systolic: formData.blood_pressure_systolic ? parseInt(formData.blood_pressure_systolic) : null,
                    blood_pressure_diastolic: formData.blood_pressure_diastolic ? parseInt(formData.blood_pressure_diastolic) : null,
                    fundal_height: formData.fundal_height ? parseFloat(formData.fundal_height) : null,
                    fetal_heart_rate: formData.fetal_heart_rate ? parseInt(formData.fetal_heart_rate) : null
                })
            });
            if (response.ok) {
                onSuccess && onSuccess();
                setFormData({
                    visit_week: '',
                    weight: '',
                    blood_pressure_systolic: '',
                    blood_pressure_diastolic: '',
                    fundal_height: '',
                    fetal_heart_rate: '',
                    notes: ''
                });
            }
        } catch (error) {
            console.error('Error recording ANC visit:', error);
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
                📋 {t(language, 'record_anc_visit') || 'Record ANC Visit'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'visit_week') || 'Visit Week'} *</label>
                    <input
                        type="number"
                        style={styles.input}
                        value={formData.visit_week}
                        onChange={(e) => setFormData({...formData, visit_week: e.target.value})}
                        placeholder="e.g., 16, 24, 32"
                        required
                    />
                </div>
                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'weight') || 'Weight (kg)'}</label>
                        <input
                            type="number"
                            step="0.1"
                            style={styles.input}
                            value={formData.weight}
                            onChange={(e) => setFormData({...formData, weight: e.target.value})}
                            placeholder="70.5"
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
                </div>
                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'fundal_height') || 'Fundal Height (cm)'}</label>
                        <input
                            type="number"
                            step="0.1"
                            style={styles.input}
                            value={formData.fundal_height}
                            onChange={(e) => setFormData({...formData, fundal_height: e.target.value})}
                            placeholder="24"
                        />
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'fetal_heart_rate') || 'Fetal Heart Rate (bpm)'}</label>
                        <input
                            type="number"
                            style={styles.input}
                            value={formData.fetal_heart_rate}
                            onChange={(e) => setFormData({...formData, fetal_heart_rate: e.target.value})}
                            placeholder="140"
                        />
                    </div>
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'notes') || 'Notes'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.notes}
                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                        placeholder={t(language, 'clinical_observations') || 'Clinical observations...'}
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
                        {isLoading ? t(language, 'recording') || 'Recording...' : t(language, 'record_visit') || 'Record Visit'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ANCVisitForm;