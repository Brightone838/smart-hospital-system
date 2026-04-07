import React, { useState } from 'react';

const API_URL = 'http://localhost:8080';

function Vaccinations({ token, showMessage }) {
    const [activeTab, setActiveTab] = useState('schedule');
    const [childId, setChildId] = useState('');
    const [schedule, setSchedule] = useState([]);
    const [upcomingVaccines, setUpcomingVaccines] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Administer vaccine form
    const [adminForm, setAdminForm] = useState({
        child_id: '',
        vaccine_name: '',
        batch_number: ''
    });

    // Kenya Vaccine Schedule (17 vaccines)
    const vaccineList = [
        "BCG", "Polio 0 (OPV)", "Hepatitis B (Birth dose)",
        "DPT-HepB-Hib 1", "Pneumococcal 1 (PCV10)", "Rotavirus 1",
        "DPT-HepB-Hib 2", "Pneumococcal 2 (PCV10)", "Rotavirus 2",
        "DPT-HepB-Hib 3", "Pneumococcal 3 (PCV10)", "Rotavirus 3",
        "Measles-Rubella 1", "Yellow Fever",
        "Measles-Rubella 2", "Typhoid", "HPV (Girls)"
    ];

    // Fetch vaccine schedule for a child
    const fetchSchedule = async () => {
        if (!childId) {
            showMessage('Please enter Child ID', 'error');
            return;
        }
        
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/vaccinations/schedule/${childId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                setSchedule(data);
                showMessage(`Schedule loaded for child ID: ${childId}`, 'success');
            } else if (response.status === 404) {
                showMessage('Child not found. Please check the Child ID.', 'error');
                setSchedule([]);
            } else {
                showMessage('Failed to load schedule', 'error');
            }
        } catch (error) {
            showMessage('Error: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch upcoming vaccinations
    const fetchUpcoming = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/vaccinations/upcoming`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                setUpcomingVaccines(data);
                if (data.length === 0) {
                    showMessage('No upcoming vaccinations in the next 30 days', 'info');
                } else {
                    showMessage(`${data.length} upcoming vaccines found`, 'success');
                }
            } else {
                showMessage('Failed to load upcoming vaccines', 'error');
            }
        } catch (error) {
            showMessage('Error: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Administer vaccine
    const administerVaccine = async () => {
        if (!adminForm.child_id || !adminForm.vaccine_name || !adminForm.batch_number) {
            showMessage('Please fill all fields', 'error');
            return;
        }
        
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/vaccinations/administer/${adminForm.child_id}/${encodeURIComponent(adminForm.vaccine_name)}?batch_number=${adminForm.batch_number}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showMessage(data.message || 'Vaccine administered successfully!', 'success');
                setAdminForm({ child_id: '', vaccine_name: '', batch_number: '' });
                
                // Refresh schedule if the same child
                if (adminForm.child_id === childId) {
                    fetchSchedule();
                }
            } else {
                showMessage(data.detail || 'Failed to administer vaccine', 'error');
            }
        } catch (error) {
            showMessage('Error: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        container: { padding: '20px' },
        tabNav: { display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' },
        tabButton: { padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '16px', borderRadius: '8px', transition: 'all 0.3s' },
        activeTab: { background: '#0ea5e9', color: 'white' },
        inactiveTab: { background: '#e2e8f0', color: '#1e293b' },
        card: { background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '20px' },
        formGroup: { marginBottom: '15px' },
        label: { display: 'block', marginBottom: '5px', fontWeight: '500' },
        input: { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px' },
        select: { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', fontSize: '16px' },
        button: { background: '#0ea5e9', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' },
        buttonDisabled: { background: '#94a3b8', cursor: 'not-allowed' },
        table: { width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '10px', overflow: 'hidden', marginTop: '15px' },
        th: { padding: '12px', textAlign: 'left', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
        td: { padding: '12px', borderBottom: '1px solid #e2e8f0' },
        statusScheduled: { color: '#f59e0b', fontWeight: 'bold' },
        statusAdministered: { color: '#10b981', fontWeight: 'bold' },
        statusMissed: { color: '#ef4444', fontWeight: 'bold' },
        upcomingCard: { padding: '15px', borderBottom: '1px solid #e2e8f0', cursor: 'pointer', transition: 'background 0.3s' },
        grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'schedule' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('schedule')}>View Schedule</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'administer' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('administer')}>Administer Vaccine</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'upcoming' ? styles.activeTab : styles.inactiveTab) }} onClick={() => { setActiveTab('upcoming'); fetchUpcoming(); }}>Upcoming Vaccines</button>
            </div>

            {/* View Schedule Tab */}
            {activeTab === 'schedule' && (
                <div style={styles.card}>
                    <h3>📅 Child Vaccination Schedule</h3>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                        <input 
                            type="number" 
                            style={styles.input} 
                            value={childId} 
                            onChange={(e) => setChildId(e.target.value)} 
                            placeholder="Enter Child ID" 
                        />
                        <button onClick={fetchSchedule} style={styles.button} disabled={isLoading}>
                            {isLoading ? 'Loading...' : 'Load Schedule'}
                        </button>
                    </div>
                    
                    {schedule.length > 0 && (
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    <th style={styles.th}>Vaccine Name</th>
                                    <th style={styles.th}>Due Date</th>
                                    <th style={styles.th}>Dose</th>
                                    <th style={styles.th}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {schedule.map((vaccine, index) => (
                                    <tr key={index}>
                                        <td style={styles.td}>{vaccine.vaccine_name}</td>
                                        <td style={styles.td}>{vaccine.due_date}</td>
                                        <td style={styles.td}>Dose {vaccine.dose_number}</td>
                                        <td style={styles.td}>
                                            <span style={
                                                vaccine.status === 'administered' ? styles.statusAdministered :
                                                vaccine.status === 'missed' ? styles.statusMissed :
                                                styles.statusScheduled
                                            }>
                                                {vaccine.status.toUpperCase()}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    
                    {schedule.length === 0 && childId && (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                            No vaccine schedule found. Please check the Child ID.
                        </div>
                    )}
                    
                    {!childId && (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                            🔍 Enter a Child ID to view their vaccination schedule
                        </div>
                    )}
                </div>
            )}

            {/* Administer Vaccine Tab */}
            {activeTab === 'administer' && (
                <div style={styles.card}>
                    <h3>💉 Administer Vaccine</h3>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Child ID:</label>
                            <input type="number" style={styles.input} value={adminForm.child_id} onChange={(e) => setAdminForm({...adminForm, child_id: e.target.value})} placeholder="Enter Child ID" />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Vaccine Name:</label>
                            <select style={styles.select} value={adminForm.vaccine_name} onChange={(e) => setAdminForm({...adminForm, vaccine_name: e.target.value})}>
                                <option value="">Select Vaccine</option>
                                {vaccineList.map((vaccine, idx) => (
                                    <option key={idx} value={vaccine}>{vaccine}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Batch Number:</label>
                        <input type="text" style={styles.input} value={adminForm.batch_number} onChange={(e) => setAdminForm({...adminForm, batch_number: e.target.value})} placeholder="e.g., BATCH-2024-001" />
                    </div>
                    <button onClick={administerVaccine} style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                        {isLoading ? 'Administering...' : 'Administer Vaccine'}
                    </button>
                </div>
            )}

            {/* Upcoming Vaccines Tab */}
            {activeTab === 'upcoming' && (
                <div style={styles.card}>
                    <h3>📋 Upcoming Vaccinations (Next 30 Days)</h3>
                    <button onClick={fetchUpcoming} style={{ ...styles.button, marginBottom: '20px', ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                        {isLoading ? 'Loading...' : 'Refresh List'}
                    </button>
                    
                    {upcomingVaccines.length > 0 && (
                        <div>
                            {upcomingVaccines.map((vaccine, index) => (
                                <div key={index} style={styles.upcomingCard}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <strong>{vaccine.child_name}</strong> (ID: {vaccine.child_id})
                                        </div>
                                        <div style={{ color: '#f59e0b' }}>
                                            Due in {vaccine.days_until_due} days
                                        </div>
                                    </div>
                                    <div style={{ marginTop: '5px', color: '#64748b' }}>
                                        💉 {vaccine.vaccine} - Due: {vaccine.due_date}
                                    </div>
                                    {vaccine.mother_phone && (
                                        <div style={{ marginTop: '5px', fontSize: '12px', color: '#0ea5e9' }}>
                                            📱 Mother: {vaccine.mother_phone}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {upcomingVaccines.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                            ✅ No upcoming vaccinations in the next 30 days
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default Vaccinations;