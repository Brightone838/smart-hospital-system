import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import LoadingSpinner from '../Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const DoctorSelector = ({ selectedDoctorId, onDoctorSelect, token }) => {
    const { language } = useLanguage();
    const [doctors, setDoctors] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchDoctors();
    }, []);

    const fetchDoctors = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/users?role=doctor`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setDoctors(data);
            } else {
                // Fallback mock data
                setDoctors([
                    { id: 1, full_name: 'Dr. Sarah Kimani', specialty: 'General Medicine', experience: 12, avatar: '👩‍⚕️' },
                    { id: 2, full_name: 'Dr. James Otieno', specialty: 'Pediatrics', experience: 8, avatar: '👨‍⚕️' },
                    { id: 3, full_name: 'Dr. Mary Wanjiku', specialty: 'Obstetrics & Gynecology', experience: 15, avatar: '👩‍⚕️' },
                    { id: 4, full_name: 'Dr. Peter Mwangi', specialty: 'Cardiology', experience: 10, avatar: '👨‍⚕️' }
                ]);
            }
        } catch (error) {
            console.error('Error fetching doctors:', error);
            // Fallback mock data
            setDoctors([
                { id: 1, full_name: 'Dr. Sarah Kimani', specialty: 'General Medicine', experience: 12, avatar: '👩‍⚕️' },
                { id: 2, full_name: 'Dr. James Otieno', specialty: 'Pediatrics', experience: 8, avatar: '👨‍⚕️' },
                { id: 3, full_name: 'Dr. Mary Wanjiku', specialty: 'Obstetrics & Gynecology', experience: 15, avatar: '👩‍⚕️' }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredDoctors = doctors.filter(doctor =>
        doctor.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
        searchInput: {
            width: '100%',
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '14px',
            marginBottom: '16px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        doctorsGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px'
        },
        doctorCard: {
            background: 'var(--bg-primary)',
            borderRadius: '12px',
            padding: '16px',
            border: '2px solid var(--border-light)',
            cursor: 'pointer',
            transition: 'all 0.2s'
        },
        selectedCard: {
            borderColor: 'var(--primary)',
            background: 'rgba(14, 165, 233, 0.05)'
        },
        doctorHeader: {
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '12px'
        },
        doctorAvatar: {
            width: '50px',
            height: '50px',
            background: 'var(--gray-200)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px'
        },
        doctorInfo: {
            flex: 1
        },
        doctorName: {
            fontSize: '16px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        doctorSpecialty: {
            fontSize: '13px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
        },
        doctorDetails: {
            display: 'flex',
            gap: '16px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-light)',
            fontSize: '12px',
            color: 'var(--text-tertiary)'
        },
        selectIndicator: {
            marginTop: '12px',
            textAlign: 'center',
            fontSize: '12px',
            color: 'var(--primary)',
            fontWeight: '500'
        },
        noResults: {
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
        }
    };

    if (isLoading) {
        return <LoadingSpinner />;
    }

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                👨‍⚕️ {t(language, 'select_doctor') || 'Select Doctor'}
            </h3>
            
            <input
                type="text"
                style={styles.searchInput}
                placeholder={t(language, 'search_doctor') || 'Search by name or specialty...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
            />

            <div style={styles.doctorsGrid}>
                {filteredDoctors.map(doctor => (
                    <div
                        key={doctor.id}
                        style={{
                            ...styles.doctorCard,
                            ...(selectedDoctorId === doctor.id ? styles.selectedCard : {})
                        }}
                        onClick={() => onDoctorSelect(doctor.id)}
                        onMouseEnter={(e) => {
                            if (selectedDoctorId !== doctor.id) {
                                e.currentTarget.style.borderColor = 'var(--primary)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (selectedDoctorId !== doctor.id) {
                                e.currentTarget.style.borderColor = 'var(--border-light)';
                            }
                        }}
                    >
                        <div style={styles.doctorHeader}>
                            <div style={styles.doctorAvatar}>
                                {doctor.avatar || '👨‍⚕️'}
                            </div>
                            <div style={styles.doctorInfo}>
                                <div style={styles.doctorName}>{doctor.full_name}</div>
                                <div style={styles.doctorSpecialty}>{doctor.specialty}</div>
                            </div>
                        </div>
                        <div style={styles.doctorDetails}>
                            <span>⭐ {doctor.experience} years exp.</span>
                            <span>🩺 {doctor.specialty}</span>
                        </div>
                        {selectedDoctorId === doctor.id && (
                            <div style={styles.selectIndicator}>
                                ✅ {t(language, 'selected') || 'Selected'}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {filteredDoctors.length === 0 && (
                <div style={styles.noResults}>
                    {t(language, 'no_doctors_found') || 'No doctors found matching your search'}
                </div>
            )}
        </div>
    );
};

export default DoctorSelector;