import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ConfirmDialog from '../components/Common/ConfirmDialog';

const API_URL = 'http://localhost:8080';

function LabResults({ token, showMessage }) {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('orders');
    const [labOrders, setLabOrders] = useState([]);
    const [patients, setPatients] = useState([]);
    const [searchPhone, setSearchPhone] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [orderForm, setOrderForm] = useState({
        test_name: '',
        test_category: 'Blood',
        priority: 'normal',
        notes: ''
    });
    const [resultForm, setResultForm] = useState({
        order_id: '',
        result: '',
        interpretation: '',
        normal_range: ''
    });
    const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

    const showConfirm = (title, message, onConfirm) => {
        setConfirmDialog({ isOpen: true, title, message, onConfirm: () => {
            onConfirm();
            setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null });
        }});
    };

    // Search patient by phone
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

    // Fetch lab orders
    const fetchLabOrders = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/lab/orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setLabOrders(data);
            }
        } catch (error) {
            showMessage('Error fetching lab orders', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Create lab order
    const createLabOrder = async (e) => {
        e.preventDefault();
        if (!selectedPatient) {
            showMessage('Please select a patient first', 'error');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/lab/orders`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: selectedPatient.id,
                    test_name: orderForm.test_name,
                    test_category: orderForm.test_category,
                    priority: orderForm.priority,
                    notes: orderForm.notes,
                    requested_by: 1
                })
            });

            if (response.ok) {
                showMessage('Lab order created successfully', 'success');
                setOrderForm({ test_name: '', test_category: 'Blood', priority: 'normal', notes: '' });
                setSelectedPatient(null);
                setSearchPhone('');
                setPatients([]);
                fetchLabOrders();
            } else {
                const error = await response.json();
                showMessage(error.detail || 'Failed to create order', 'error');
            }
        } catch (error) {
            showMessage('Error creating lab order', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Add lab results
    const addLabResults = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/lab/orders/${resultForm.order_id}/results`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    result: resultForm.result,
                    interpretation: resultForm.interpretation,
                    normal_range: resultForm.normal_range
                })
            });

            if (response.ok) {
                showMessage('Lab results added successfully', 'success');
                setResultForm({ order_id: '', result: '', interpretation: '', normal_range: '' });
                fetchLabOrders();
            } else {
                showMessage('Failed to add results', 'error');
            }
        } catch (error) {
            showMessage('Error adding results', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLabOrders();
    }, []);

    const styles = {
        container: { padding: '20px' },
        tabNav: { display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px' },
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
        statusCompleted: { color: '#10b981', fontWeight: 'bold' },
        searchResult: { marginTop: '10px', padding: '10px', background: '#f0fdf4', borderRadius: '8px', maxHeight: '200px', overflowY: 'auto' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'orders' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('orders')}>📋 Lab Orders</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'new' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('new')}>🆕 New Lab Order</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'results' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('results')}>🔬 Add Results</button>
            </div>

            {activeTab === 'new' && (
                <div style={styles.card}>
                    <h3>New Lab Order</h3>
                    
                    {/* Search Patient */}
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
                        <form onSubmit={createLabOrder}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Test Name:</label>
                                <input type="text" style={styles.input} value={orderForm.test_name} onChange={(e) => setOrderForm({...orderForm, test_name: e.target.value})} placeholder="e.g., Complete Blood Count, Malaria Test" required />
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Test Category:</label>
                                <select style={styles.select} value={orderForm.test_category} onChange={(e) => setOrderForm({...orderForm, test_category: e.target.value})}>
                                    <option>Blood</option>
                                    <option>Urine</option>
                                    <option>Imaging</option>
                                    <option>Microbiology</option>
                                    <option>Pathology</option>
                                </select>
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Priority:</label>
                                <select style={styles.select} value={orderForm.priority} onChange={(e) => setOrderForm({...orderForm, priority: e.target.value})}>
                                    <option value="normal">Normal</option>
                                    <option value="urgent">Urgent</option>
                                    <option value="emergency">Emergency</option>
                                </select>
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Notes:</label>
                                <textarea style={styles.input} rows="3" value={orderForm.notes} onChange={(e) => setOrderForm({...orderForm, notes: e.target.value})} placeholder="Additional instructions..."></textarea>
                            </div>
                            <button type="submit" style={styles.button} disabled={isLoading}>Create Lab Order</button>
                        </form>
                    )}
                </div>
            )}

            {activeTab === 'orders' && (
                <div style={styles.card}>
                    <h3>Lab Orders</h3>
                    <button onClick={fetchLabOrders} style={{ ...styles.button, marginBottom: '15px' }}>Refresh</button>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>Order ID</th>
                                <th style={styles.th}>Patient</th>
                                <th style={styles.th}>Test Name</th>
                                <th style={styles.th}>Category</th>
                                <th style={styles.th}>Status</th>
                                <th style={styles.th}>Priority</th>
                                <th style={styles.th}>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {labOrders.map(order => (
                                <tr key={order.id}>
                                    <td style={styles.td}>#{order.id}</td>
                                    <td style={styles.td}>{order.patient_name}</td>
                                    <td style={styles.td}>{order.test_name}</td>
                                    <td style={styles.td}>{order.test_category}</td>
                                    <td style={styles.td}>
                                        <span style={order.status === 'completed' ? styles.statusCompleted : styles.statusPending}>
                                            {order.status.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={styles.td}>{order.priority.toUpperCase()}</td>
                                    <td style={styles.td}>{new Date(order.requested_date).toLocaleDateString()}</td>
                                </tr>
                            ))}
                            {labOrders.length === 0 && (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '20px' }}>No lab orders found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'results' && (
                <div style={styles.card}>
                    <h3>Add Lab Results</h3>
                    <form onSubmit={addLabResults}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Order ID:</label>
                            <input type="number" style={styles.input} value={resultForm.order_id} onChange={(e) => setResultForm({...resultForm, order_id: e.target.value})} placeholder="Enter Order ID" required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Result:</label>
                            <textarea style={styles.input} rows="4" value={resultForm.result} onChange={(e) => setResultForm({...resultForm, result: e.target.value})} placeholder="Enter test results..." required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Normal Range:</label>
                            <input type="text" style={styles.input} value={resultForm.normal_range} onChange={(e) => setResultForm({...resultForm, normal_range: e.target.value})} placeholder="e.g., 4.5-11.0 x10^9/L" />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Interpretation:</label>
                            <textarea style={styles.input} rows="2" value={resultForm.interpretation} onChange={(e) => setResultForm({...resultForm, interpretation: e.target.value})} placeholder="Clinical interpretation of results..."></textarea>
                        </div>
                        <button type="submit" style={styles.button} disabled={isLoading}>Submit Results</button>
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

export default LabResults;