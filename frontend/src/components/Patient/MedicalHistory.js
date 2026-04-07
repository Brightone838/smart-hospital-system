import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import LoadingSpinner from '../Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const MedicalHistory = ({ patientId, token }) => {
    const { language } = useLanguage();
    const [medicalRecords, setMedicalRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedRecord, setSelectedRecord] = useState(null);

    useEffect(() => {
        fetchMedicalHistory();
    }, [patientId]);

    const fetchMedicalHistory = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/${patientId}/medical-history`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setMedicalRecords(data);
            }
        } catch (error) {
            console.error('Error fetching medical history:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginTop: '20px'
        },
        title: {
            fontSize: '18px',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
    recordCard: {
        background: 'var(--bg-primary)',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '12px',
        border: '1px solid var(--border-light)',
        cursor: 'pointer',
        transition: 'all 0.2s'
    },
    recordHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px'
    },
    recordDate: {
        fontSize: '12px',
        color: 'var(--text-secondary)'
    },
    recordDiagnosis: {
        fontSize: '14px',
        fontWeight: '500',
        color: 'var(--text-primary)',
        marginBottom: '4px'
    },
    recordSymptoms: {
        fontSize: '13px',
        color: 'var(--text-secondary)'
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
    },
    modal: {
        background: 'var(--bg-secondary)',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '500px',
        width: '90%',
        maxHeight: '80vh',
        overflow: 'auto'
    },
    modalTitle: {
        fontSize: '18px',
        fontWeight: '600',
        marginBottom: '16px',
        color: 'var(--text-primary)'
    },
    closeButton: {
        background: 'var(--primary)',
        color: 'white',
        border: 'none',
        padding: '8px 16px',
        borderRadius: '6px',
        cursor: 'pointer',
        marginTop: '16px'
    }
};

if (isLoading) {
    return <LoadingSpinner />;
}

return (
    <div style={styles.container}>
        <h3 style={styles.title}>
            {t(language, 'medical_history') || 'Medical History'}
        </h3>
        {medicalRecords.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '20px' }}>
                {t(language, 'no_medical_records') || 'No medical records found'}
            </p>
        ) : (
            medicalRecords.map(record => (
                <div 
                    key={record.id} 
                    style={styles.recordCard}
                    onClick={() => setSelectedRecord(record)}
                >
                    <div style={styles.recordHeader}>
                        <span style={styles.recordDate}>
                            {new Date(record.visit_date).toLocaleDateString()}
                        </span>
                    </div>
                    <div style={styles.recordDiagnosis}>
                        {record.diagnosis || 'No diagnosis recorded'}
                    </div>
                    {record.symptoms && (
                        <div style={styles.recordSymptoms}>
                            {t(language, 'symptoms') || 'Symptoms'}: {record.symptoms}
                        </div>
                    )}
                </div>
            ))
        )}

        {selectedRecord && (
            <div style={styles.modalOverlay} onClick={() => setSelectedRecord(null)}>
                <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                    <h4 style={styles.modalTitle}>
                        {t(language, 'visit_details') || 'Visit Details'}
                    </h4>
                    <p><strong>{t(language, 'date') || 'Date'}:</strong> {new Date(selectedRecord.visit_date).toLocaleString()}</p>
                    <p><strong>{t(language, 'diagnosis') || 'Diagnosis'}:</strong> {selectedRecord.diagnosis || 'N/A'}</p>
                    <p><strong>{t(language, 'symptoms') || 'Symptoms'}:</strong> {selectedRecord.symptoms || 'N/A'}</p>
                    <p><strong>{t(language, 'treatment') || 'Treatment'}:</strong> {selectedRecord.treatment || 'N/A'}</p>
                    <p><strong>{t(language, 'prescription') || 'Prescription'}:</strong> {selectedRecord.prescription || 'N/A'}</p>
                    {selectedRecord.doctor_notes && (
                        <p><strong>{t(language, 'doctor_notes') || 'Doctor Notes'}:</strong> {selectedRecord.doctor_notes}</p>
                    )}
                    <button style={styles.closeButton} onClick={() => setSelectedRecord(null)}>
                        {t(language, 'close') || 'Close'}
                    </button>
                </div>
            </div>
        )}
    </div>
);
};

export default MedicalHistory;