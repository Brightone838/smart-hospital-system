import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import DiagnosisForm from '../components/Clinical/DiagnosisForm';
import PrescriptionForm from '../components/Clinical/PrescriptionForm';
import LabOrderForm from '../components/Clinical/LabOrderForm';
import DrugInteractionAlert from '../components/Clinical/DrugInteractionAlert';

const API_URL = 'http://localhost:8080';

const ClinicalWorkbench = ({ token, showMessage }) => {
    const { language } = useLanguage();
    const [activeTab, setActiveTab] = useState('diagnosis');
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [patientDetails, setPatientDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentMedications, setCurrentMedications] = useState([]);

    useEffect(() => {
        if (selectedPatient) {
            fetchPatientDetails();
            fetchCurrentMedications();
        }
    }, [selectedPatient]);

    const searchPatients = async () => {
        if (!searchTerm.trim()) {
            showMessage(t(language, 'enter_search_term') || 'Enter search term', 'error');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/search/by-phone/${searchTerm}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPatients(Array.isArray(data) ? data : [data]);
            }
        } catch (error) {
            showMessage(t(language, 'search_failed') || 'Search failed', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchPatientDetails = async () => {
        try {
            const response = await fetch(`${API_URL}/patients/${selectedPatient.id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPatientDetails(data);
            }
        } catch (error) {
            console.error('Error fetching patient details:', error);
        }
    };

    const fetchCurrentMedications = async () => {
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/prescriptions?patient_id=${selectedPatient.id}&status=pending`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                const meds = data.map(p => p.medication_name);
                setCurrentMedications(meds);
            }
        } catch (error) {
            console.error('Error fetching medications:', error);
        }
    };

    const styles = {
        container: {
            padding: '20px'
        },
        searchCard: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        title: {
            fontSize: '20px',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
        searchContainer: {
            display: 'flex',
            gap: '12px'
        },
        input: {
            flex: 1,
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        button: {
            padding: '12px 24px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
        },
        patientList: {
            marginTop: '16px',
            maxHeight: '200px',
            overflowY: 'auto'
        },
        patientItem: {
            padding: '12px',
            borderBottom: '1px solid var(--border-light)',
            cursor: 'pointer',
            transition: 'background 0.2s'
        },
        selectedPatientCard: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        patientInfo: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginTop: '12px'
        },
        infoItem: {
            display: 'flex',
            flexDirection: 'column'
        },
        infoLabel: {
            fontSize: '11px',
            color: 'var(--text-secondary)',
            textTransform: 'uppercase'
        },
        infoValue: {
            fontSize: '16px',
            fontWeight: '500',
            marginTop: '4px'
        },
        tabNav: {
            display: 'flex',
            gap: '10px',
            marginBottom: '20px',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '10px'
        },
        tabButton: {
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            borderRadius: '8px',
            transition: 'all 0.2s'
        },
        activeTab: {
            background: 'var(--primary)',
            color: 'white'
        },
        inactiveTab: {
            color: 'var(--text-secondary)'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.searchCard}>
                <h2 style={styles.title}>
                    👨‍⚕️ {t(language, 'clinical_workbench') || 'Clinical Workbench'}
                </h2>
                <div style={styles.searchContainer}>
                    <input
                        type="text"
                        style={styles.input}
                        placeholder={t(language, 'search_patient_by_phone') || 'Search patient by phone number...'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && searchPatients()}
                    />
                    <button style={styles.button} onClick={searchPatients}>
                        {t(language, 'search') || 'Search'}
                    </button>
                </div>

                {patients.length > 0 && (
                    <div style={styles.patientList}>
                        {patients.map(patient => (
                            <div
                                key={patient.id}
                                style={styles.patientItem}
                                onClick={() => setSelectedPatient(patient)}
                                onMouseEnter={(e) => e.target.style.background = 'var(--bg-tertiary)'}
                                onMouseLeave={(e) => e.target.style.background = 'transparent'}
                            >
                                <strong>{patient.first_name} {patient.last_name}</strong> - {patient.phone} (MRN: {patient.mrn})
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {selectedPatient && patientDetails && (
                <>
                    <div style={styles.selectedPatientCard}>
                        <h3>{t(language, 'selected_patient') || 'Selected Patient'}</h3>
                        <div style={styles.patientInfo}>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>{t(language, 'name') || 'Name'}</span>
                                <span style={styles.infoValue}>{patientDetails.first_name} {patientDetails.last_name}</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>MRN</span>
                                <span style={styles.infoValue}>{patientDetails.mrn}</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>{t(language, 'phone') || 'Phone'}</span>
                                <span style={styles.infoValue}>{patientDetails.phone}</span>
                            </div>
                            <div style={styles.infoItem}>
                                <span style={styles.infoLabel}>{t(language, 'date_of_birth') || 'DOB'}</span>
                                <span style={styles.infoValue}>{new Date(patientDetails.date_of_birth).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>

                    <DrugInteractionAlert 
                        medications={currentMedications}
                        token={token}
                    />

                    <div style={styles.tabNav}>
                        <button
                            style={{ ...styles.tabButton, ...(activeTab === 'diagnosis' ? styles.activeTab : styles.inactiveTab) }}
                            onClick={() => setActiveTab('diagnosis')}
                        >
                            📝 {t(language, 'diagnosis') || 'Diagnosis'}
                        </button>
                        <button
                            style={{ ...styles.tabButton, ...(activeTab === 'prescription' ? styles.activeTab : styles.inactiveTab) }}
                            onClick={() => setActiveTab('prescription')}
                        >
                            💊 {t(language, 'prescription') || 'Prescription'}
                        </button>
                        <button
                            style={{ ...styles.tabButton, ...(activeTab === 'lab' ? styles.activeTab : styles.inactiveTab) }}
                            onClick={() => setActiveTab('lab')}
                        >
                            🔬 {t(language, 'lab_orders') || 'Lab Orders'}
                        </button>
                    </div>

                    {activeTab === 'diagnosis' && (
                        <DiagnosisForm
                            patientId={selectedPatient.id}
                            token={token}
                            onSuccess={() => showMessage(t(language, 'diagnosis_saved') || 'Diagnosis saved', 'success')}
                        />
                    )}

                    {activeTab === 'prescription' && (
                        <PrescriptionForm
                            patientId={selectedPatient.id}
                            token={token}
                            onSuccess={() => showMessage(t(language, 'prescription_created') || 'Prescription created', 'success')}
                        />
                    )}

                    {activeTab === 'lab' && (
                        <LabOrderForm
                            patientId={selectedPatient.id}
                            token={token}
                            onSuccess={() => showMessage(t(language, 'lab_order_created') || 'Lab order created', 'success')}
                        />
                    )}
                </>
            )}

            {!selectedPatient && patients.length === 0 && (
                <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-secondary)' }}>
                    🔍 {t(language, 'search_for_patient') || 'Search for a patient to begin clinical work'}
                </div>
            )}
        </div>
    );
};

export default ClinicalWorkbench;