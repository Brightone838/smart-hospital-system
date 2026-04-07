import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const DrugInteractionAlert = ({ medications, token }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [interactions, setInteractions] = useState([]);
    const [checked, setChecked] = useState(false);

    const checkInteractions = async () => {
        if (!medications || medications.length < 2) return;
        
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/drug-interactions/check`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ medications })
            });
            if (response.ok) {
                const data = await response.json();
                setInteractions(data.interactions || []);
                setChecked(true);
            }
        } catch (error) {
            console.error('Error checking drug interactions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getSeverityColor = (severity) => {
        switch (severity?.toLowerCase()) {
            case 'major': return '#ef4444';
            case 'moderate': return '#f59e0b';
            case 'minor': return '#10b981';
            default: return '#64748b';
        }
    };

    const getSeverityBgColor = (severity) => {
        switch (severity?.toLowerCase()) {
            case 'major': return '#fee2e2';
            case 'moderate': return '#fef3c7';
            case 'minor': return '#d1fae5';
            default: return '#f1f5f9';
        }
    };

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px'
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px'
        },
        title: {
            fontSize: '16px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        button: {
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: '500'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        },
        interactionCard: {
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '12px',
            border: '1px solid var(--border-light)'
        },
        interactionHeader: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px'
        },
        severityBadge: {
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '11px',
            fontWeight: '600',
            textTransform: 'uppercase'
        },
        drugNames: {
            fontSize: '14px',
            fontWeight: '500',
            color: 'var(--text-primary)',
            marginBottom: '8px'
        },
        description: {
            fontSize: '13px',
            color: 'var(--text-secondary)',
            marginBottom: '8px'
        },
        recommendation: {
            fontSize: '12px',
            color: '#ef4444',
            marginTop: '8px',
            paddingTop: '8px',
            borderTop: '1px solid var(--border-light)'
        },
        noInteractions: {
            textAlign: 'center',
            padding: '20px',
            color: 'var(--text-secondary)'
        }
    };

    if (!medications || medications.length < 2) {
        return null;
    }

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <span style={styles.title}>
                    💊 {t(language, 'drug_interaction_checker') || 'Drug Interaction Checker'}
                </span>
                <button 
                    onClick={checkInteractions}
                    style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                    disabled={isLoading}
                >
                    {isLoading ? t(language, 'checking') || 'Checking...' : t(language, 'check_interactions') || 'Check Interactions'}
                </button>
            </div>

            {checked && interactions.length === 0 && (
                <div style={styles.noInteractions}>
                    ✅ {t(language, 'no_interactions_found') || 'No drug interactions found'}
                </div>
            )}

            {interactions.map((interaction, idx) => (
                <div key={idx} style={styles.interactionCard}>
                    <div style={styles.interactionHeader}>
                        <span style={styles.drugNames}>
                            {interaction.drug1} + {interaction.drug2}
                        </span>
                        <span style={{
                            ...styles.severityBadge,
                            background: getSeverityBgColor(interaction.severity),
                            color: getSeverityColor(interaction.severity)
                        }}>
                            {interaction.severity?.toUpperCase()}
                        </span>
                    </div>
                    <div style={styles.description}>
                        {interaction.description}
                    </div>
                    <div style={styles.recommendation}>
                        ⚠️ {interaction.recommendation}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default DrugInteractionAlert;