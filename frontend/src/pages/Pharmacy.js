import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ConfirmDialog from '../components/Common/ConfirmDialog';

const API_URL = 'http://localhost:8080';

function Pharmacy({ token, showMessage }) {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('prescriptions');
    const [prescriptions, setPrescriptions] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [patients, setPatients] = useState([]);
    const [searchPhone, setSearchPhone] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [prescriptionForm, setPrescriptionForm] = useState({
        medication_name: '',
        dosage: '',
        frequency: '',
        duration_days: '',
        quantity: '',
        instructions: ''
    });
    const [stockForm, setStockForm] = useState({
        medication_name: '',
        batch_number: '',
        quantity: '',
        unit_price: '',
        expiry_date: '',
        supplier: ''
    });
    const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

    const showConfirm = (title, message, onConfirm) => {
        setConfirmDialog({ isOpen: true, title, message, onConfirm: () => {
            onConfirm();
            setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
        }});
    };

    // Search patient
    const searchPatient = async () => {
        if (!searchPhone) {
            showMessage('Enter phone number', 'error');
            return;
        }
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/search/by-phone/${searchPhone}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPatients(data);
                if (data.length === 0) {
                    showMessage('No patient found', 'error');
                }
            }
        } catch (error) {
            showMessage('Error searching patient', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch prescriptions
    const fetchPrescriptions = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/prescriptions`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPrescriptions(data);
            }
        } catch (error) {
            showMessage('Error fetching prescriptions', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch inventory
    const fetchInventory = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/inventory`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setInventory(data);
            }
        } catch (error) {
            showMessage('Error fetching inventory', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch alerts
    const fetchAlerts = async () => {
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/inventory/alerts`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setAlerts(data);
            }
        } catch (error) {
            console.error('Error fetching alerts', error);
        }
    };

    // Create prescription
    const createPrescription = async (e) => {
        e.preventDefault();
        if (!selectedPatient) {
            showMessage('Please select a patient first', 'error');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/prescriptions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: selectedPatient.id,
                    medication_name: prescriptionForm.medication_name,
                    dosage: prescriptionForm.dosage,
                    frequency: prescriptionForm.frequency,
                    duration_days: parseInt(prescriptionForm.duration_days),
                    quantity: parseInt(prescriptionForm.quantity),
                    instructions: prescriptionForm.instructions,
                    prescribed_by: 1
                })
            });

            if (response.ok) {
                showMessage('Prescription created successfully', 'success');
                setPrescriptionForm({ medication_name: '', dosage: '', frequency: '', duration_days: '', quantity: '', instructions: '' });
                setSelectedPatient(null);
                setSearchPhone('');
                setPatients([]);
                fetchPrescriptions();
            } else {
                const error = await response.json();
                showMessage(error.detail || 'Failed to create prescription', 'error');
            }
        } catch (error) {
            showMessage('Error creating prescription', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Dispense medication
    const dispenseMedication = async (prescriptionId) => {
        showConfirm('Confirm Dispense', 'Has this medication been dispensed to the patient?', async () => {
            setIsLoading(true);
            try {
                const response = await fetch(`${API_URL}/clinical/pharmacy/prescriptions/${prescriptionId}/dispense`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });

                if (response.ok) {
                    showMessage('Medication dispensed successfully', 'success');
                    fetchPrescriptions();
                    fetchInventory();
                } else {
                    showMessage('Failed to dispense medication', 'error');
                }
            } catch (error) {
                showMessage('Error dispensing medication', 'error');
            } finally {
                setIsLoading(false);
            }
        });
    };

    // Add stock
    const addStock = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/pharmacy/inventory`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    medication_name: stockForm.medication_name,
                    batch_number: stockForm.batch_number,
                    quantity: parseInt(stockForm.quantity),
                    unit_price: parseFloat(stockForm.unit_price),
                    expiry_date: stockForm.expiry_date,
                    supplier: stockForm.supplier
                })
            });

            if (response.ok) {
                showMessage('Stock added successfully', 'success');
                setStockForm({ medication_name: '', batch_number: '', quantity: '', unit_price: '', expiry_date: '', supplier: '' });
                fetchInventory();
                fetchAlerts();
            } else {
                showMessage('Failed to add stock', 'error');
            }
        } catch (error) {
            showMessage('Error adding stock', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPrescriptions();
        fetchInventory();
        fetchAlerts();
    }, []);

    const styles = {
        container: { padding: '20px' },
        tabNav: { display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' },
        tabButton: { padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '16px', borderRadius: '8px' },
        activeTab: { background: '#0ea5e9', color: 'white' },
        inactiveTab: { background: '#e2e8f0', color: '#1e293b' },
        card: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '20px' },
        formGroup: { marginBottom: '15px' },
        label: { display: 'block', marginBottom: '5px', fontWeight: '500' },
        input: { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px' },
        select: { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px' },
        button: { background: '#0ea5e9', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' },
        table: { width: '100%', borderCollapse: 'collapse' },
        th: { padding: '12px', textAlign: 'left', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
        td: { padding: '12px', borderBottom: '1px solid #e2e8f0' },
        statusPending: { color: '#f59e0b', fontWeight: 'bold' },
        statusDispensed: { color: '#10b981', fontWeight: 'bold' },
        alertCard: { background: '#fef2e8', padding: '15px', borderRadius: '10px', marginBottom: '10px', borderLeft: '4px solid #f59e0b' },
        searchResult: { marginTop: '10px', padding: '10px', background: '#f0fdf4', borderRadius: '8px', maxHeight: '200px', overflowY: 'auto' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'prescriptions' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('prescriptions')}>📋 Prescriptions</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'new' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('new')}>🆕 New Prescription</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'inventory' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('inventory')}>📦 Inventory</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'stock' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('stock')}>➕ Add Stock</button>
            </div>

            {alerts.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                    {alerts.map((alert, idx) => (
                        <div key={idx} style={styles.alertCard}>
                            <strong>⚠️ Low Stock Alert:</strong> {alert.medication_name} - Only {alert.current_stock} units left. {alert.action_required}
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'new' && (
                <div style={styles.card}>
                    <h3>New Prescription</h3>
                    
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Search Patient by Phone:</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input type="tel" style={styles.input} value={searchPhone} onChange={(e) => setSearchPhone(e.target.value)} placeholder="254700000000" />
                            <button onClick={searchPatient} style={styles.button} disabled={isLoading}>Search</button>
                        </div>
                    </div>

                    {patients.length > 0 && (
                        <div style={styles.searchResult}>
                            <h4>Select Patient:</h4>
                            {patients.map(patient => (
                                <div key={patient.id} style={{ padding: '10px', borderBottom: '1px solid #ddd', cursor: 'pointer' }} onClick={() => {
                                    setSelectedPatient(patient);
                                    setPatients([]);
                                    setSearchPhone('');
                                    showMessage(`Selected: ${patient.first_name} ${patient.last_name}`, 'success');
                                }}>
                                    <strong>{patient.first_name} {patient.last_name}</strong> - MRN: {patient.mrn} - Phone: {patient.phone}
                                </div>
                            ))}
                        </div>
                    )}

                    {selectedPatient && (
                        <div style={{ background: '#d1fae5', padding: '10px', borderRadius: '8px', marginBottom: '15px' }}>
                            ✅ Patient: {selectedPatient.first_name} {selectedPatient.last_name} (MRN: {selectedPatient.mrn})
                        </div>
                    )}

                    {selectedPatient && (
                        <form onSubmit={createPrescription}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Medication Name:</label>
                                <input type="text" style={styles.input} value={prescriptionForm.medication_name} onChange={(e) => setPrescriptionForm({...prescriptionForm, medication_name: e.target.value})} placeholder="e.g., Paracetamol 500mg" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Dosage:</label>
                                <input type="text" style={styles.input} value={prescriptionForm.dosage} onChange={(e) => setPrescriptionForm({...prescriptionForm, dosage: e.target.value})} placeholder="e.g., 1 tablet" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Frequency:</label>
                                <input type="text" style={styles.input} value={prescriptionForm.frequency} onChange={(e) => setPrescriptionForm({...prescriptionForm, frequency: e.target.value})} placeholder="e.g., Every 8 hours" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Duration (days):</label>
                                <input type="number" style={styles.input} value={prescriptionForm.duration_days} onChange={(e) => setPrescriptionForm({...prescriptionForm, duration_days: e.target.value})} placeholder="5" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Quantity:</label>
                                <input type="number" style={styles.input} value={prescriptionForm.quantity} onChange={(e) => setPrescriptionForm({...prescriptionForm, quantity: e.target.value})} placeholder="e.g., 30 tablets" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Instructions:</label>
                                <textarea style={styles.input} rows="2" value={prescriptionForm.instructions} onChange={(e) => setPrescriptionForm({...prescriptionForm, instructions: e.target.value})} placeholder="Take with food, etc."></textarea>
                            </div>
                            <button type="submit" style={styles.button} disabled={isLoading}>Create Prescription</button>
                        </form>
                    )}
                </div>
            )}

            {activeTab === 'prescriptions' && (
                <div style={styles.card}>
                    <h3>Prescriptions</h3>
                    <button onClick={fetchPrescriptions} style={{ ...styles.button, marginBottom: '15px' }}>Refresh</button>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>ID</th>
                                <th style={styles.th}>Patient</th>
                                <th style={styles.th}>Medication</th>
                                <th style={styles.th}>Dosage</th>
                                <th style={styles.th}>Quantity</th>
                                <th style={styles.th}>Status</th>
                                <th style={styles.th}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {prescriptions.map(pres => (
                                <tr key={pres.id}>
                                    <td style={styles.td}>#{pres.id}</td>
                                    <td style={styles.td}>{pres.patient_name}</td>
                                    <td style={styles.td}>{pres.medication_name}</td>
                                    <td style={styles.td}>{pres.dosage} - {pres.frequency} for {pres.duration_days} days</td>
                                    <td style={styles.td}>{pres.quantity} units</td>
                                    <td style={styles.td}>
                                        <span style={pres.status === 'dispensed' ? styles.statusDispensed : styles.statusPending}>
                                            {pres.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={styles.td}>
                                        {pres.status === 'pending' && (
                                            <button onClick={() => dispenseMedication(pres.id)} style={{ background: '#10b981', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Dispense</button>
                                        )}
                                        {pres.status === 'dispensed' && <span>✅ Dispensed</span>}
                                    </td>
                                </tr>
                            ))}
                            {prescriptions.length === 0 && (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>No prescriptions found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'inventory' && (
                <div style={styles.card}>
                    <h3>Medication Inventory</h3>
                    <button onClick={fetchInventory} style={{ ...styles.button, marginBottom: '15px' }}>Refresh</button>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>Medication</th>
                                <th style={styles.th}>Batch Number</th>
                                <th style={styles.th}>Quantity</th>
                                <th style={styles.th}>Unit Price (KES)</th>
                                <th style={styles.th}>Expiry Date</th>
                                <th style={styles.th}>Supplier</th>
                            </tr>
                        </thead>
                        <tbody>
                            {inventory.map(item => (
                                <tr key={item.id}>
                                    <td style={styles.td}>{item.medication_name}</td>
                                    <td style={styles.td}>{item.batch_number}</td>
                                    <td style={styles.td}>{item.quantity}</td>
                                    <td style={styles.td}>KES {item.unit_price}</td>
                                    <td style={styles.td}>{new Date(item.expiry_date).toLocaleDateString()}</td>
                                    <td style={styles.td}>{item.supplier || '—'}</td>
                                </tr>
                            ))}
                            {inventory.length === 0 && (
                                <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>No inventory items found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'stock' && (
                <div style={styles.card}>
                    <h3>Add Medication Stock</h3>
                    <form onSubmit={addStock}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Medication Name:</label>
                            <input type="text" style={styles.input} value={stockForm.medication_name} onChange={(e) => setStockForm({...stockForm, medication_name: e.target.value})} placeholder="e.g., Paracetamol 500mg" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Batch Number:</label>
                            <input type="text" style={styles.input} value={stockForm.batch_number} onChange={(e) => setStockForm({...stockForm, batch_number: e.target.value})} placeholder="BATCH-2024-001" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Quantity:</label>
                            <input type="number" style={styles.input} value={stockForm.quantity} onChange={(e) => setStockForm({...stockForm, quantity: e.target.value})} placeholder="100" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Unit Price (KES):</label>
                            <input type="number" step="0.01" style={styles.input} value={stockForm.unit_price} onChange={(e) => setStockForm({...stockForm, unit_price: e.target.value})} placeholder="50.00" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Expiry Date:</label>
                            <input type="date" style={styles.input} value={stockForm.expiry_date} onChange={(e) => setStockForm({...stockForm, expiry_date: e.target.value})} required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Supplier:</label>
                            <input type="text" style={styles.input} value={stockForm.supplier} onChange={(e) => setStockForm({...stockForm, supplier: e.target.value})} placeholder="Supplier name" />
                        </div>
                        <button type="submit" style={styles.button} disabled={isLoading}>Add to Inventory</button>
                    </form>
                </div>
            )}

            <ConfirmDialog 
                isOpen={confirmDialog.isOpen}
                title={confirmDialog.title}
                message={confirmDialog.message}
                onConfirm={confirmDialog.onConfirm}
                onCancel={() => setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null })}
            />
        </div>
    );
}

export default Pharmacy;