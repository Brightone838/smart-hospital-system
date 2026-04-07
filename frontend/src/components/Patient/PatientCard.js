import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const PatientCard = ({ patient, onViewDetails, onEdit, onDelete, showActions = true }) => {
    const { language } = useLanguage();
    const [isHovered, setIsHovered] = useState(false);

    const styles = {
        card: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '16px',
            boxShadow: 'var(--shadow)',
            border: '1px solid var(--border-light)',
            transition: 'transform 0.2s, box-shadow 0.2s',
            cursor: 'pointer'
        },
        cardHover: {
            transform: 'translateY(-2px)',
            boxShadow: 'var(--shadow-md)'
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-light)'
        },
        name: {
            fontSize: '18px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        mrn: {
            fontSize: '12px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
        },
        details: {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
            marginBottom: '16px'
        },
        detailItem: {
            display: 'flex',
            flexDirection: 'column'
        },
        detailLabel: {
            fontSize: '11px',
            color: 'var(--text-secondary)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
        },
        detailValue: {
            fontSize: '14px',
            fontWeight: '500',
            color: 'var(--text-primary)',
            marginTop: '4px'
        },
        priorityBadge: {
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '600',
            textTransform: 'uppercase'
        },
        priorityEmergency: {
            background: '#fee2e2',
            color: '#ef4444'
        },
        priorityUrgent: {
            background: '#fef3c7',
            color: '#f59e0b'
        },
        priorityNormal: {
            background: '#d1fae5',
            color: '#10b981'
        },
        actions: {
            display: 'flex',
            gap: '8px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px solid var(--border-light)'
        },
        button: {
            padding: '6px 12px',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '500',
            transition: 'background 0.2s'
        },
        viewButton: {
            background: 'var(--primary)',
            color: 'white'
        },
        editButton: {
            background: '#f59e0b',
            color: 'white'
        },
        deleteButton: {
            background: '#ef4444',
            color: 'white'
        }
    };

    const getPriorityStyle = (priority) => {
        switch (priority?.toLowerCase()) {
            case 'emergency':
                return styles.priorityEmergency;
            case 'urgent':
                return styles.priorityUrgent;
            default:
                return styles.priorityNormal;
        }
    };

    return (
        <div 
            style={{ ...styles.card, ...(isHovered ? styles.cardHover : {}) }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={() => onViewDetails && onViewDetails(patient)}
        >
            <div style={styles.header}>
                <div>
                    <div style={styles.name}>
                        {patient.first_name} {patient.last_name}
                    </div>
                    <div style={styles.mrn}>MRN: {patient.mrn}</div>
                </div>
                {patient.priority && (
                    <span style={{ ...styles.priorityBadge, ...getPriorityStyle(patient.priority) }}>
                        {patient.priority}
                    </span>
                )}
            </div>

            <div style={styles.details}>
                <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>{t(language, 'phone') || 'Phone'}</span>
                    <span style={styles.detailValue}>{patient.phone}</span>
                </div>
                <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>{t(language, 'date_of_birth') || 'DOB'}</span>
                    <span style={styles.detailValue}>
                        {new Date(patient.date_of_birth).toLocaleDateString()}
                    </span>
                </div>
                <div style={styles.detailItem}>
                    <span style={styles.detailLabel}>{t(language, 'gender') || 'Gender'}</span>
                    <span style={styles.detailValue}>{patient.gender}</span>
                </div>
                {patient.blood_type && (
                    <div style={styles.detailItem}>
                        <span style={styles.detailLabel}>Blood Type</span>
                        <span style={styles.detailValue}>{patient.blood_type}</span>
                    </div>
                )}
            </div>

            {showActions && (
                <div style={styles.actions}>
                    <button 
                        style={{ ...styles.button, ...styles.viewButton }}
                        onClick={(e) => { e.stopPropagation(); onViewDetails && onViewDetails(patient); }}
                    >
                        {t(language, 'view_details') || 'View Details'}
                    </button>
                    <button 
                        style={{ ...styles.button, ...styles.editButton }}
                        onClick={(e) => { e.stopPropagation(); onEdit && onEdit(patient); }}
                    >
                        {t(language, 'edit') || 'Edit'}
                    </button>
                    <button 
                        style={{ ...styles.button, ...styles.deleteButton }}
                        onClick={(e) => { e.stopPropagation(); onDelete && onDelete(patient); }}
                    >
                        {t(language, 'delete') || 'Delete'}
                    </button>
                </div>
            )}
        </div>
    );
};

export default PatientCard;
