import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import PatientCard from '../components/Patient/PatientCard';

const API_URL = 'http://localhost:8080';

const PatientSearch = ({ token, showMessage }) => {
    const { language } = useLanguage();
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState('phone');
    const [patients, setPatients] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState(null);

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            showMessage(t(language, 'enter_search_term') || 'Enter search term', 'error');
            return;
        }

        setIsLoading(true);
        try {
            let url;
            if (searchType === 'phone') {
                url = `${API_URL}/patients/search/by-phone/${searchTerm}`;
            } else if (searchType === 'mrn') {
                url = `${API_URL}/patients/search/by-mrn/${searchTerm}`;
            } else {
                url = `${API_URL}/patients/search/by-name?q=${encodeURIComponent(searchTerm)}`;
            }
            
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                setPatients(Array.isArray(data) ? data : [data]);
                if ((Array.isArray(data) && data.length === 0) || (!Array.isArray(data) && !data)) {
                    showMessage(t(language, 'no_patients_found') || 'No patients found', 'info');
                }
            } else {
                showMessage(t(language, 'search_failed') || 'Search failed', 'error');
            }
        } catch (error) {
            showMessage(t(language, 'network_error') || 'Network error', 'error');
        } finally {
            setIsLoading(false);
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
        searchTypeContainer: {
            display: 'flex',
            gap: '16px',
            marginBottom: '16px'
        },
        searchTypeLabel: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer'
        },
        radio: {
            width: '16px',
            height: '16px',
            cursor: 'pointer'
        },
        searchInputContainer: {
            display: 'flex',
            gap: '12px',
            marginBottom: '16px'
        },
        input: {
            flex: 1,
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '14px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        button: {
            padding: '12px 24px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        },
        resultsContainer: {
            marginTop: '20px'
        },
        resultsTitle: {
            fontSize: '16px',
            fontWeight: '500',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
        noResults: {
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.searchCard}>
                <h2 style={styles.title}>
                    🔍 {t(language, 'search_patients') || 'Search Patients'}
                </h2>

                <div style={styles.searchTypeContainer}>
                    <label style={styles.searchTypeLabel}>
                        <input
                            type="radio"
                            style={styles.radio}
                            value="phone"
                            checked={searchType === 'phone'}
                            onChange={() => setSearchType('phone')}
                        />
                        {t(language, 'phone_number') || 'Phone Number'}
                    </label>
                    <label style={styles.searchTypeLabel}>
                        <input
                            type="radio"
                            style={styles.radio}
                            value="mrn"
                            checked={searchType === 'mrn'}
                            onChange={() => setSearchType('mrn')}
                        />
                        MRN
                    </label>
                    <label style={styles.searchTypeLabel}>
                        <input
                            type="radio"
                            style={styles.radio}
                            value="name"
                            checked={searchType === 'name'}
                            onChange={() => setSearchType('name')}
                        />
                        {t(language, 'name') || 'Name'}
                    </label>
                </div>

                <div style={styles.searchInputContainer}>
                    <input
                        type="text"
                        style={styles.input}
                        placeholder={
                            searchType === 'phone' ? '254700000000' :
                            searchType === 'mrn' ? 'MRN-20241201-XXXX' :
                            t(language, 'enter_name') || 'Enter patient name'
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    />
                    <button 
                        style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                        onClick={handleSearch}
                        disabled={isLoading}
                    >
                        {isLoading ? <LoadingSpinner size="small" /> : t(language, 'search') || 'Search'}
                    </button>
                </div>
            </div>

            {patients.length > 0 && (
                <div style={styles.resultsContainer}>
                    <h3 style={styles.resultsTitle}>
                        {t(language, 'search_results') || 'Search Results'} ({patients.length})
                    </h3>
                    {patients.map(patient => (
                        <PatientCard
                            key={patient.id}
                            patient={patient}
                            onViewDetails={() => setSelectedPatient(patient)}
                            showActions={true}
                        />
                    ))}
                </div>
            )}

            {selectedPatient && (
                <div style={styles.modalOverlay} onClick={() => setSelectedPatient(null)}>
                    <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                        <h3>{selectedPatient.first_name} {selectedPatient.last_name}</h3>
                        <p><strong>MRN:</strong> {selectedPatient.mrn}</p>
                        <p><strong>{t(language, 'phone') || 'Phone'}:</strong> {selectedPatient.phone}</p>
                        <p><strong>{t(language, 'date_of_birth') || 'DOB'}:</strong> {new Date(selectedPatient.date_of_birth).toLocaleDateString()}</p>
                        <p><strong>{t(language, 'gender') || 'Gender'}:</strong> {selectedPatient.gender}</p>
                        {selectedPatient.blood_type && <p><strong>Blood Type:</strong> {selectedPatient.blood_type}</p>}
                        <button style={styles.closeButton} onClick={() => setSelectedPatient(null)}>
                            {t(language, 'close') || 'Close'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PatientSearch;