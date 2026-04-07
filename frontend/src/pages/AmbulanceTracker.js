import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

function AmbulanceTracker({ token, showMessage }) {
    const { language } = useLanguage();
    const [ambulances, setAmbulances] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedAmbulance, setSelectedAmbulance] = useState(null);

    useEffect(() => {
        fetchAmbulances();
        const interval = setInterval(fetchAmbulances, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchAmbulances = async () => {
        try {
            const response = await fetch(`${API_URL}/emergency/ambulances`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setAmbulances(data);
            }
        } catch (error) {
            console.error('Error fetching ambulances:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'available': return '#10b981';
            case 'en_route': return '#f59e0b';
            case 'on_scene': return '#ef4444';
            case 'transporting': return '#8b5cf6';
            case 'at_hospital': return '#0ea5e9';
            default: return '#94a3b8';
        }
    };

    const getStatusText = (status) => {
        const texts = {
            available: 'Available',
            en_route: 'En Route',
            on_scene: 'On Scene',
            transporting: 'Transporting',
            at_hospital: 'At Hospital',
            off_duty: 'Off Duty'
        };
        return texts[status] || status;
    };

    const styles = {
        container: { padding: '20px' },
        card: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '20px' },
        ambulanceGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' },
        ambulanceCard: { background: 'white', padding: '15px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', borderLeft: '4px solid #0ea5e9' },
        statusBadge: { display: 'inline-block', padding: '4px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', color: 'white' },
        table: { width: '100%', borderCollapse: 'collapse' },
        th: { padding: '12px', textAlign: 'left', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
        td: { padding: '12px', borderBottom: '1px solid #e2e8f0' },
        button: { background: '#0ea5e9', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '8px', cursor: 'pointer' }
    };

    if (isLoading) {
        return <LoadingSpinner text={t(language, 'loading')} />;
    }

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h2>🚑 Ambulance Tracker</h2>
                <p>Real-time ambulance locations and status</p>
            </div>

            <div style={styles.ambulanceGrid}>
                {ambulances.map(amb => (
                    <div key={amb.id} style={styles.ambulanceCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <h3 style={{ margin: 0 }}>{amb.vehicle_number}</h3>
                            <span style={{ ...styles.statusBadge, background: getStatusColor(amb.status) }}>
                                {getStatusText(amb.status)}
                            </span>
                        </div>
                        <p><strong>Driver:</strong> {amb.driver_name}</p>
                        <p><strong>Phone:</strong> {amb.driver_phone}</p>
                        <p><strong>Last Update:</strong> {new Date(amb.last_update).toLocaleTimeString()}</p>
                        {amb.eta_minutes && <p><strong>ETA:</strong> {amb.eta_minutes} min</p>}
                        <button style={styles.button} onClick={() => setSelectedAmbulance(amb)}>View Details</button>
                    </div>
                ))}
            </div>

            {selectedAmbulance && (
                <div style={styles.card}>
                    <h3>Ambulance Details: {selectedAmbulance.vehicle_number}</h3>
                    <table style={styles.table}>
                        <tbody>
                            <tr><td style={styles.td}><strong>Vehicle Number:</strong></td><td style={styles.td}>{selectedAmbulance.vehicle_number}</td></tr>
                            <tr><td style={styles.td}><strong>Driver:</strong></td><td style={styles.td}>{selectedAmbulance.driver_name}</td></tr>
                            <tr><td style={styles.td}><strong>Driver Phone:</strong></td><td style={styles.td}>{selectedAmbulance.driver_phone}</td></tr>
                            <tr><td style={styles.td}><strong>Status:</strong></td><td style={styles.td}>{getStatusText(selectedAmbulance.status)}</td></tr>
                            <tr><td style={styles.td}><strong>Location:</strong></td><td style={styles.td}>Lat: {selectedAmbulance.latitude}, Lon: {selectedAmbulance.longitude}</td></tr>
                            <tr><td style={styles.td}><strong>Last Update:</strong></td><td style={styles.td}>{new Date(selectedAmbulance.last_update).toLocaleString()}</td></tr>
                        </tbody>
                    </table>
                    <button style={styles.button} onClick={() => setSelectedAmbulance(null)}>Close</button>
                </div>
            )}
        </div>
    );
}

export default AmbulanceTracker;