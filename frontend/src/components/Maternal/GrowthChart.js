import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import LoadingSpinner from '../Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const GrowthChart = ({ childId, token }) => {
    const { language } = useLanguage();
    const [growthRecords, setGrowthRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeMetric, setActiveMetric] = useState('weight');

    useEffect(() => {
        fetchGrowthRecords();
    }, [childId]);

    const fetchGrowthRecords = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/growth/${childId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setGrowthRecords(data);
            }
        } catch (error) {
            console.error('Error fetching growth records:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getPercentileColor = (percentile) => {
        if (percentile < 5) return '#ef4444';
        if (percentile < 15) return '#f59e0b';
        if (percentile <= 85) return '#10b981';
        if (percentile <= 95) return '#f59e0b';
        return '#ef4444';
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
        metricSelector: {
            display: 'flex',
            gap: '10px',
            marginBottom: '20px',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '10px'
        },
        metricButton: {
            padding: '8px 16px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            borderRadius: '8px',
            transition: 'all 0.2s'
        },
        activeMetric: {
            background: 'var(--primary)',
            color: 'white'
        },
        inactiveMetric: {
            color: 'var(--text-secondary)'
        },
        chartContainer: {
            marginTop: '20px',
            overflowX: 'auto'
        },
        chart: {
            minWidth: '500px'
        },
        barContainer: {
            display: 'flex',
            alignItems: 'center',
            marginBottom: '12px',
            gap: '10px'
        },
        ageLabel: {
            width: '60px',
            fontSize: '12px',
            color: 'var(--text-secondary)'
        },
        barWrapper: {
            flex: 1,
            height: '30px',
            background: 'var(--bg-primary)',
            borderRadius: '15px',
            overflow: 'hidden'
        },
        bar: {
            height: '100%',
            borderRadius: '15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            paddingRight: '8px',
            fontSize: '11px',
            fontWeight: '500',
            color: 'white'
        },
        valueLabel: {
            width: '50px',
            fontSize: '12px',
            color: 'var(--text-primary)',
            textAlign: 'right'
        },
        percentileInfo: {
            marginTop: '20px',
            padding: '12px',
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            fontSize: '13px'
        },
        percentileGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '10px',
            marginTop: '10px'
        },
        percentileItem: {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px'
        },
        percentileColor: {
            width: '16px',
            height: '16px',
            borderRadius: '4px'
        }
    };

    const getBarColor = (value, metric) => {
        if (metric === 'weight') {
            if (value < 5) return '#ef4444';
            if (value < 10) return '#f59e0b';
            return '#10b981';
        }
        return '#0ea5e9';
    };

    const getMaxValue = () => {
        if (activeMetric === 'weight') {
            const max = Math.max(...growthRecords.map(r => r.weight || 0), 15);
            return Math.ceil(max / 2) * 2;
        }
        const max = Math.max(...growthRecords.map(r => r.height || 0), 100);
        return Math.ceil(max / 10) * 10;
    };

    if (isLoading) {
        return <LoadingSpinner />;
    }

    if (growthRecords.length === 0) {
        return (
            <div style={styles.container}>
                <h3 style={styles.title}>
                    📊 {t(language, 'growth_chart') || 'Growth Chart'}
                </h3>
                <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    {t(language, 'no_growth_records') || 'No growth records available'}
                </p>
            </div>
        );
    }

    const maxValue = getMaxValue();

    return (
        <div style={styles.container}>
            <h3 style={styles.title}>
                📊 {t(language, 'growth_chart') || 'Growth Chart'}
            </h3>

            <div style={styles.metricSelector}>
                <button
                    style={{ ...styles.metricButton, ...(activeMetric === 'weight' ? styles.activeMetric : styles.inactiveMetric) }}
                    onClick={() => setActiveMetric('weight')}
                >
                    {t(language, 'weight') || 'Weight (kg)'}
                </button>
                <button
                    style={{ ...styles.metricButton, ...(activeMetric === 'height' ? styles.activeMetric : styles.inactiveMetric) }}
                    onClick={() => setActiveMetric('height')}
                >
                    {t(language, 'height') || 'Height (cm)'}
                </button>
            </div>

            <div style={styles.chartContainer}>
                <div style={styles.chart}>
                    {growthRecords.map((record, idx) => {
                        const value = activeMetric === 'weight' ? record.weight : record.height;
                        const percentage = (value / maxValue) * 100;
                        return (
                            <div key={idx} style={styles.barContainer}>
                                <div style={styles.ageLabel}>
                                    {record.age_months} mo
                                </div>
                                <div style={styles.barWrapper}>
                                    <div style={{
                                        ...styles.bar,
                                        width: `${percentage}%`,
                                        background: getBarColor(value, activeMetric)
                                    }}>
                                        {value}
                                    </div>
                                </div>
                                <div style={styles.valueLabel}>
                                    {value} {activeMetric === 'weight' ? 'kg' : 'cm'}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {activeMetric === 'weight' && (
                <div style={styles.percentileInfo}>
                    <strong>{t(language, 'percentile_guide') || 'Percentile Guide'}:</strong>
                    <div style={styles.percentileGrid}>
                        <div style={styles.percentileItem}>
                            <div style={{ ...styles.percentileColor, background: '#ef4444' }}></div>
                            <span>&lt;5th - Underweight</span>
                        </div>
                        <div style={styles.percentileItem}>
                            <div style={{ ...styles.percentileColor, background: '#f59e0b' }}></div>
                            <span>5th-15th - Low normal</span>
                        </div>
                        <div style={styles.percentileItem}>
                            <div style={{ ...styles.percentileColor, background: '#10b981' }}></div>
                            <span>15th-85th - Normal</span>
                        </div>
                        <div style={styles.percentileItem}>
                            <div style={{ ...styles.percentileColor, background: '#f59e0b' }}></div>
                            <span>85th-95th - High normal</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GrowthChart;