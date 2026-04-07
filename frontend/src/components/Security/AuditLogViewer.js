import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';
import LoadingSpinner from '../Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const AuditLogViewer = ({ token }) => {
    const { language } = useLanguage();
    const [logs, setLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState('');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });

    useEffect(() => {
        fetchAuditLogs();
    }, []);

    const fetchAuditLogs = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/security/audit/logs?limit=100`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setLogs(data);
            }
        } catch (error) {
            console.error('Error fetching audit logs:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getActionColor = (action) => {
        if (action.includes('LOGIN_SUCCESS')) return '#10b981';
        if (action.includes('LOGIN_FAILED')) return '#ef4444';
        if (action.includes('DELETE')) return '#ef4444';
        if (action.includes('UPDATE')) return '#f59e0b';
        if (action.includes('CREATE') || action.includes('REGISTER')) return '#0ea5e9';
        return '#64748b';
    };

    const getActionIcon = (action) => {
        if (action.includes('LOGIN_SUCCESS')) return '✅';
        if (action.includes('LOGIN_FAILED')) return '❌';
        if (action.includes('DELETE')) return '🗑️';
        if (action.includes('UPDATE')) return '✏️';
        if (action.includes('CREATE') || action.includes('REGISTER')) return '➕';
        return '📋';
    };

    const filteredLogs = logs.filter(log => {
        if (filter && !log.action.toLowerCase().includes(filter.toLowerCase()) && 
            !log.resource?.toLowerCase().includes(filter.toLowerCase())) {
            return false;
        }
        if (dateRange.start) {
            const logDate = new Date(log.timestamp);
            const startDate = new Date(dateRange.start);
            if (logDate < startDate) return false;
        }
        if (dateRange.end) {
            const logDate = new Date(log.timestamp);
            const endDate = new Date(dateRange.end);
            endDate.setHours(23, 59, 59);
            if (logDate > endDate) return false;
        }
        return true;
    });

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
        filters: {
            display: 'flex',
            gap: '12px',
            marginBottom: '20px',
            flexWrap: 'wrap'
        },
        filterInput: {
            flex: 1,
            padding: '10px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        dateInput: {
            padding: '10px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        refreshButton: {
            padding: '10px 20px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
        },
        tableContainer: {
            overflowX: 'auto'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse'
        },
        th: {
            padding: '12px',
            textAlign: 'left',
            background: 'var(--bg-tertiary)',
            borderBottom: '1px solid var(--border-light)',
            fontWeight: '600'
        },
        td: {
            padding: '12px',
            borderBottom: '1px solid var(--border-light)',
            fontSize: '13px'
        },
        actionBadge: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '500'
        },
        noLogs: {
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
                📋 {t(language, 'audit_logs') || 'Audit Logs'}
            </h3>

            <div style={styles.filters}>
                <input
                    type="text"
                    style={styles.filterInput}
                    placeholder={t(language, 'filter_by_action') || 'Filter by action or resource...'}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                />
                <input
                    type="date"
                    style={styles.dateInput}
                    value={dateRange.start}
                    onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                />
                <input
                    type="date"
                    style={styles.dateInput}
                    value={dateRange.end}
                    onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                />
                <button style={styles.refreshButton} onClick={fetchAuditLogs}>
                    🔄 {t(language, 'refresh') || 'Refresh'}
                </button>
            </div>

            <div style={styles.tableContainer}>
                {filteredLogs.length === 0 ? (
                    <div style={styles.noLogs}>
                        {t(language, 'no_audit_logs') || 'No audit logs found'}
                    </div>
                ) : (
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>{t(language, 'timestamp') || 'Timestamp'}</th>
                                <th style={styles.th}>{t(language, 'action') || 'Action'}</th>
                                <th style={styles.th}>{t(language, 'resource') || 'Resource'}</th>
                                <th style={styles.th}>{t(language, 'user_id') || 'User ID'}</th>
                                <th style={styles.th}>{t(language, 'ip_address') || 'IP Address'}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLogs.map((log, idx) => (
                                <tr key={idx}>
                                    <td style={styles.td}>
                                        {new Date(log.timestamp).toLocaleString()}
                                    </td>
                                    <td style={styles.td}>
                                        <span style={{
                                            ...styles.actionBadge,
                                            background: `${getActionColor(log.action)}20`,
                                            color: getActionColor(log.action)
                                        }}>
                                            {getActionIcon(log.action)} {log.action}
                                        </span>
                                    </td>
                                    <td style={styles.td}>{log.resource}</td>
                                    <td style={styles.td}>{log.user_id || 'System'}</td>
                                    <td style={styles.td}>{log.ip_address || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default AuditLogViewer;