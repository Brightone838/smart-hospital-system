import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import LoadingSpinner from '../Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const VaccinationCalendar = ({ childId, token }) => {
    const { language } = useLanguage();
    const [schedule, setSchedule] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date());

    useEffect(() => {
        fetchSchedule();
    }, [childId]);

    const fetchSchedule = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/vaccinations/schedule/${childId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setSchedule(data);
            }
        } catch (error) {
            console.error('Error fetching vaccine schedule:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case 'administered':
                return { background: '#d1fae5', color: '#10b981', icon: '✅' };
            case 'missed':
                return { background: '#fee2e2', color: '#ef4444', icon: '❌' };
            default:
                return { background: '#fef3c7', color: '#f59e0b', icon: '⏳' };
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
        calendarGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '16px'
        },
        vaccineCard: {
            background: 'var(--bg-primary)',
            borderRadius: '12px',
            padding: '16px',
            border: '1px solid var(--border-light)',
            transition: 'transform 0.2s'
        },
        vaccineHeader: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
        },
        vaccineName: {
            fontSize: '16px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        statusBadge: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '500'
        },
        dueDate: {
            fontSize: '13px',
            color: 'var(--text-secondary)',
            marginBottom: '8px'
        },
        doseInfo: {
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            marginTop: '8px',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-light)'
        }
    };

    if (isLoading) {
        return <LoadingSpinner />;
    }

    const getMonthName = (date) => {
        return date.toLocaleDateString(language === 'sw' ? 'sw-KE' : 'en-US', { month: 'long', year: 'numeric' });
    };

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                📅 {t(language, 'vaccination_calendar') || 'Vaccination Calendar'}
            </h3>

            {schedule.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    {t(language, 'no_vaccine_schedule') || 'No vaccine schedule available'}
                </p>
            ) : (
                <div style={styles.calendarGrid}>
                    {schedule.map((vaccine, idx) => {
                        const statusStyle = getStatusStyle(vaccine.status);
                        return (
                            <div key={idx} style={styles.vaccineCard}>
                                <div style={styles.vaccineHeader}>
                                    <span style={styles.vaccineName}>{vaccine.vaccine_name}</span>
                                    <span style={{ ...styles.statusBadge, background: statusStyle.background, color: statusStyle.color }}>
                                        {statusStyle.icon} {vaccine.status}
                                    </span>
                                </div>
                                <div style={styles.dueDate}>
                                    📅 {t(language, 'due_date') || 'Due Date'}: {new Date(vaccine.due_date).toLocaleDateString()}
                                </div>
                                <div style={styles.doseInfo}>
                                    {t(language, 'dose') || 'Dose'}: {vaccine.dose_number}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default VaccinationCalendar;