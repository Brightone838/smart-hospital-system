import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const TriageResults = ({ triageResult, patientName, onClose }) => {
    const { language } = useLanguage();

    const getPriorityColor = (priority) => {
        switch (priority?.toLowerCase()) {
            case 'emergency': return '#ef4444';
            case 'urgent': return '#f59e0b';
            default: return '#10b981';
        }
    };

    const getPriorityBgColor = (priority) => {
        switch (priority?.toLowerCase()) {
            case 'emergency': return '#fee2e2';
            case 'urgent': return '#fef3c7';
            default: return '#d1fae5';
        }
    };

    const styles = {
        container: {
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
        card: {
            background: 'var(--bg-secondary)',
            borderRadius: '16px',
            padding: '24px',
            maxWidth: '450px',
            width: '90%',
            textAlign: 'center',
            boxShadow: 'var(--shadow-lg)'
        },
        priorityBadge: {
            display: 'inline-block',
            padding: '8px 24px',
            borderRadius: '30px',
            fontSize: '18px',
            fontWeight: 'bold',
            marginBottom: '20px'
        },
        confidence: {
            fontSize: '36px',
            fontWeight: 'bold',
            margin: '10px 0'
        },
        reasoning: {
            background: 'var(--bg-primary)',
            padding: '16px',
            borderRadius: '8px',
            margin: '16px 0',
            textAlign: 'left',
            fontSize: '14px',
            color: 'var(--text-secondary)'
        },
        action: {
            background: getPriorityColor(triageResult?.priority),
            color: 'white',
            padding: '12px',
            borderRadius: '8px',
            margin: '16px 0',
            fontWeight: '500'
        },
        button: {
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '14px',
            marginTop: '16px'
        }
    };

    if (!triageResult) return null;

    return (
        <div style={styles.container} onClick={onClose}>
            <div style={styles.card} onClick={(e) => e.stopPropagation()}>
                <h3>🏥 {t(language, 'ai_triage_results') || 'AI Triage Results'}</h3>
                <p style={{ margin: '10px 0', color: 'var(--text-secondary)' }}>
                    {t(language, 'patient') || 'Patient'}: <strong>{patientName}</strong>
                </p>
                
                <div style={{
                    ...styles.priorityBadge,
                    background: getPriorityBgColor(triageResult.priority),
                    color: getPriorityColor(triageResult.priority)
                }}>
                    {triageResult.priority?.toUpperCase()}
                </div>

                <div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                        {t(language, 'confidence_score') || 'Confidence Score'}
                    </div>
                    <div style={styles.confidence}>
                        {(triageResult.confidence * 100).toFixed(0)}%
                    </div>
                </div>

                <div style={styles.reasoning}>
                    <strong>{t(language, 'reasoning') || 'Reasoning'}:</strong><br />
                    {triageResult.reasoning}
                </div>

                <div style={styles.action}>
                    🚨 {triageResult.recommended_action}
                </div>

                <button style={styles.button} onClick={onClose}>
                    {t(language, 'close') || 'Close'}
                </button>
            </div>
        </div>
    );
};

export default TriageResults;
