import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const Reports = ({ token, showMessage }) => {
    const { language } = useLanguage();
    const [reportType, setReportType] = useState('daily');
    const [dateRange, setDateRange] = useState({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });
    const [isGenerating, setIsGenerating] = useState(false);
    const [reportData, setReportData] = useState(null);

    const generateReport = async () => {
        setIsGenerating(true);
        try {
            let url = '';
            if (reportType === 'daily') {
                url = `${API_URL}/analytics/reports/daily?date=${dateRange.startDate}`;
            } else if (reportType === 'monthly') {
                const [year, month] = dateRange.startDate.split('-');
                url = `${API_URL}/analytics/reports/monthly?year=${year}&month=${parseInt(month)}`;
            } else if (reportType === 'patient') {
                url = `${API_URL}/analytics/patients/trends?days=30`;
            } else if (reportType === 'queue') {
                url = `${API_URL}/analytics/queue/analytics?days=7`;
            } else if (reportType === 'vaccination') {
                url = `${API_URL}/analytics/vaccinations/coverage`;
            }
            
            const response = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setReportData(data);
                showMessage(t(language, 'report_generated') || 'Report generated successfully', 'success');
            } else {
                showMessage(t(language, 'generation_failed') || 'Failed to generate report', 'error');
            }
        } catch (error) {
            showMessage(t(language, 'network_error') || 'Network error', 'error');
        } finally {
            setIsGenerating(false);
        }
    };

    const exportReport = async (format) => {
        setIsGenerating(true);
        try {
            const response = await fetch(`${API_URL}/analytics/reports/export/${reportType}?format=${format}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.${format}`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                window.URL.revokeObjectURL(url);
                showMessage(t(language, 'export_successful') || 'Export successful', 'success');
            } else {
                showMessage(t(language, 'export_failed') || 'Export failed', 'error');
            }
        } catch (error) {
            showMessage(t(language, 'network_error') || 'Network error', 'error');
        } finally {
            setIsGenerating(false);
        }
    };

    const styles = {
        container: {
            padding: '20px'
        },
        title: {
            fontSize: '24px',
            fontWeight: '600',
            marginBottom: '24px',
            color: 'var(--text-primary)'
        },
        grid: {
            display: 'grid',
            gridTemplateColumns: '1fr 2fr',
            gap: '24px'
        },
        sidebar: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px'
        },
        main: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px'
        },
        sectionTitle: {
            fontSize: '18px',
            fontWeight: '600',
            marginBottom: '16px',
            color: 'var(--text-primary)'
        },
        reportTypeGroup: {
            marginBottom: '20px'
        },
        reportLabel: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px',
            cursor: 'pointer',
            borderRadius: '8px',
            transition: 'background 0.2s'
        },
        radio: {
            width: '16px',
            height: '16px',
            cursor: 'pointer'
        },
        dateInput: {
            width: '100%',
            padding: '10px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            marginBottom: '16px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        button: {
            width: '100%',
            padding: '12px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            marginBottom: '12px'
        },
        exportButtons: {
            display: 'flex',
            gap: '12px',
            marginTop: '20px'
        },
        exportButton: {
            flex: 1,
            padding: '10px',
            background: 'var(--success)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
        },
        reportCard: {
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '16px'
        },
        statGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '16px',
            marginBottom: '20px'
        },
        statCard: {
            textAlign: 'center',
            padding: '16px',
            background: 'var(--bg-secondary)',
            borderRadius: '8px'
        },
        statValue: {
            fontSize: '28px',
            fontWeight: 'bold',
            color: 'var(--primary)'
        },
        statLabel: {
            fontSize: '12px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '16px'
        },
        th: {
            padding: '10px',
            textAlign: 'left',
            borderBottom: '1px solid var(--border-light)',
            background: 'var(--bg-tertiary)'
        },
        td: {
            padding: '10px',
            borderBottom: '1px solid var(--border-light)'
        },
        noData: {
            textAlign: 'center',
            padding: '40px',
            color: 'var(--text-secondary)'
        }
    };

    const reportTypes = [
        { value: 'daily', label: t(language, 'daily_report') || 'Daily Report', icon: '📅' },
        { value: 'monthly', label: t(language, 'monthly_report') || 'Monthly Report', icon: '📆' },
        { value: 'patient', label: t(language, 'patient_trends') || 'Patient Trends', icon: '👥' },
        { value: 'queue', label: t(language, 'queue_analytics') || 'Queue Analytics', icon: '⏳' },
        { value: 'vaccination', label: t(language, 'vaccination_coverage') || 'Vaccination Coverage', icon: '💉' }
    ];

    return (
        <div style={styles.container}>
            <h1 style={styles.title}>📊 {t(language, 'reports_dashboard') || 'Reports Dashboard'}</h1>
            <div style={styles.grid}>
                <div style={styles.sidebar}>
                    <h3 style={styles.sectionTitle}>{t(language, 'report_type') || 'Report Type'}</h3>
                    {reportTypes.map(type => (
                        <div key={type.value} style={styles.reportTypeGroup}>
                            <label style={styles.reportLabel}>
                                <input type="radio" style={styles.radio} name="reportType" value={type.value} checked={reportType === type.value} onChange={() => setReportType(type.value)} />
                                <span>{type.icon} {type.label}</span>
                            </label>
                        </div>
                    ))}
                    
                    <h3 style={{ ...styles.sectionTitle, marginTop: '20px' }}>{t(language, 'date_range') || 'Date Range'}</h3>
                    <input type="date" style={styles.dateInput} value={dateRange.startDate} onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})} />
                    {reportType === 'daily' && <input type="date" style={styles.dateInput} value={dateRange.endDate} onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})} />}
                    
                    <button style={styles.button} onClick={generateReport} disabled={isGenerating}>
                        {isGenerating ? <LoadingSpinner size="small" /> : `📈 ${t(language, 'generate_report') || 'Generate Report'}`}
                    </button>
                    
                    {reportData && (
                        <div style={styles.exportButtons}>
                            <button style={styles.exportButton} onClick={() => exportReport('pdf')}>📄 PDF</button>
                            <button style={styles.exportButton} onClick={() => exportReport('excel')}>📊 Excel</button>
                            <button style={styles.exportButton} onClick={() => exportReport('csv')}>📋 CSV</button>
                        </div>
                    )}
                </div>

                <div style={styles.main}>
                    <h3 style={styles.sectionTitle}>
                        {reportTypes.find(t => t.value === reportType)?.icon} {reportTypes.find(t => t.value === reportType)?.label}
                    </h3>
                    
                    {reportData ? (
                        reportType === 'daily' && (
                            <div>
                                <div style={styles.statGrid}>
                                    <div style={styles.statCard}><div style={styles.statValue}>{reportData.summary?.new_patients || 0}</div><div style={styles.statLabel}>{t(language, 'new_patients') || 'New Patients'}</div></div>
                                    <div style={styles.statCard}><div style={styles.statValue}>{reportData.summary?.queue_entries || 0}</div><div style={styles.statLabel}>{t(language, 'queue_entries') || 'Queue Entries'}</div></div>
                                    <div style={styles.statCard}><div style={styles.statValue}>{reportData.summary?.appointments || 0}</div><div style={styles.statLabel}>{t(language, 'appointments') || 'Appointments'}</div></div>
                                    <div style={styles.statCard}><div style={styles.statValue}>{reportData.summary?.vaccinations_administered || 0}</div><div style={styles.statLabel}>{t(language, 'vaccinations') || 'Vaccinations'}</div></div>
                                </div>
                                <p><strong>{t(language, 'report_date') || 'Report Date'}:</strong> {reportData.report_date}</p>
                            </div>
                        )
                    ) : (
                        <div style={styles.noData}>
                            📊 {t(language, 'select_report_type') || 'Select a report type and click Generate Report'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Reports;