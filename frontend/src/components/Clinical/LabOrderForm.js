import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const LabOrderForm = ({ patientId, token, onSuccess, onCancel }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        test_name: '',
        test_category: 'Blood',
        priority: 'normal',
        notes: ''
    });

    const testCategories = ['Blood', 'Urine', 'Imaging', 'Microbiology', 'Pathology', 'Cardiology'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/lab/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: patientId,
                    ...formData,
                    requested_by: 1
                })
            });
            if (response.ok) {
                onSuccess && onSuccess();
                setFormData({
                    test_name: '',
                    test_category: 'Blood',
                    priority: 'normal',
                    notes: ''
                });
            }
        } catch (error) {
            console.error('Error creating lab order:', error);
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
        select: {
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
        },
        row: {
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px'
        }
    };

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                {t(language, 'order_lab_test') || 'Order Lab Test'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'test_name') || 'Test Name'} *</label>
                    <input
                        type="text"
                        style={styles.input}
                        value={formData.test_name}
                        onChange={(e) => setFormData({...formData, test_name: e.target.value})}
                        placeholder={t(language, 'enter_test_name') || 'e.g., Complete Blood Count, Malaria Test'}
                        required
                    />
                </div>
                <div style={styles.row}>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'test_category') || 'Test Category'}</label>
                        <select 
                            style={styles.select}
                            value={formData.test_category}
                            onChange={(e) => setFormData({...formData, test_category: e.target.value})}
                        >
                            {testCategories.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>{t(language, 'priority') || 'Priority'}</label>
                        <select 
                            style={styles.select}
                            value={formData.priority}
                            onChange={(e) => setFormData({...formData, priority: e.target.value})}
                        >
                            <option value="normal">Normal</option>
                            <option value="urgent">Urgent</option>
                            <option value="emergency">Emergency</option>
                        </select>
                    </div>
                </div>
                <div style={styles.formGroup}>
                    <label style={styles.label}>{t(language, 'notes') || 'Notes'}</label>
                    <textarea
                        style={styles.textarea}
                        value={formData.notes}
                        onChange={(e) => setFormData({...formData, notes: e.target.value})}
                        placeholder={t(language, 'clinical_notes') || 'Clinical notes for lab...'}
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
                        {isLoading ? t(language, 'ordering') || 'Ordering...' : t(language, 'order_test') || 'Order Test'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default LabOrderForm;