import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

function EmergencyDispatch({ token, showMessage }) {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        patient_name: '',
        patient_phone: '',
        location_lat: '',
        location_lon: '',
        symptoms: ''
    });
    const [dispatchResult, setDispatchResult] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        
        try {
            const response = await fetch(`${API_URL}/emergency/dispatch`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: 1,
                    patient_name: formData.patient_name,
                    patient_phone: formData.patient_phone,
                    location_lat: parseFloat(formData.location_lat),
                    location_lon: parseFloat(formData.location_lon),
                    symptoms: formData.symptoms,
                    priority: 'emergency'
                })
            });
            
            const data = await response.json();
            if (response.ok) {
                setDispatchResult(data);
                showMessage('Ambulance dispatched successfully!', 'success');
            } else {
                showMessage(data.detail || 'Dispatch failed', 'error');
            }
        } catch (error) {
            showMessage('Error dispatching ambulance', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        container: { padding: '20px' },
        card: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '20px' },
        formGroup: { marginBottom: '15px' },
        label: { display: 'block', marginBottom: '5px', fontWeight: '500' },
        input: { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px' },
        button: { background: '#ef4444', color: 'white', padding: '12px 24px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' },
        resultCard: { background: '#d1fae5', padding: '20px', borderRadius: '10px', marginTop: '20px' },
        grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h2>🚨 Emergency Dispatch</h2>
                <p>Dispatch nearest ambulance to emergency location</p>
            </div>

            <div style={styles.card}>
                <form onSubmit={handleSubmit}>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Patient Name:</label>
                            <input type="text" style={styles.input} value={formData.patient_name} onChange={(e) => setFormData({...formData, patient_name: e.target.value})} required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Patient Phone:</label>
                            <input type="tel" style={styles.input} value={formData.patient_phone} onChange={(e) => setFormData({...formData, patient_phone: e.target.value})} required />
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Location Latitude:</label>
                            <input type="number" step="any" style={styles.input} value={formData.location_lat} onChange={(e) => setFormData({...formData, location_lat: e.target.value})} placeholder="-1.286389" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Location Longitude:</label>
                            <input type="number" step="any" style={styles.input} value={formData.location_lon} onChange={(e) => setFormData({...formData, location_lon: e.target.value})} placeholder="36.817223" required />
                        </div>
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Symptoms / Emergency Description:</label>
                        <textarea style={styles.input} rows="4" value={formData.symptoms} onChange={(e) => setFormData({...formData, symptoms: e.target.value})} placeholder="Describe the emergency..." required />
                    </div>
                    <button type="submit" style={styles.button} disabled={isLoading}>
                        {isLoading ? 'Dispatching...' : '🚨 Dispatch Ambulance Now'}
                    </button>
                </form>
            </div>

            {dispatchResult && (
                <div style={styles.resultCard}>
                    <h3>✅ Dispatch Confirmed</h3>
                    <p><strong>Dispatch ID:</strong> {dispatchResult.dispatch_id}</p>
                    <p><strong>Ambulance:</strong> {dispatchResult.ambulance?.vehicle_number}</p>
                    <p><strong>Driver:</strong> {dispatchResult.ambulance?.driver_name}</p>
                    <p><strong>Driver Phone:</strong> {dispatchResult.ambulance?.driver_phone}</p>
                    <p><strong>ETA:</strong> {dispatchResult.eta_minutes} minutes</p>
                    <p><strong>Distance:</strong> {dispatchResult.distance_km} km</p>
                    <p>{dispatchResult.message}</p>
                </div>
            )}
        </div>
    );
}

export default EmergencyDispatch;