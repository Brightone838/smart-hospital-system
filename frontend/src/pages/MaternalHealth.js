import React, { useState } from 'react';

const API_URL = 'http://localhost:8080';

function MaternalHealth({ token, showMessage }) {
    const [activeTab, setActiveTab] = useState('register');
    const [patients, setPatients] = useState([]);
    const [searchPhone, setSearchPhone] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    
    // Pregnancy form
    const [pregnancyForm, setPregnancyForm] = useState({
        patient_id: '',
        lmp: '',
        parity: 0,
        gravida: 1,
        is_high_risk: false,
        risk_factors: ''
    });
    
    // ANC visit form
    const [ancForm, setAncForm] = useState({
        pregnancy_id: '',
        visit_week: '',
        weight: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        fundal_height: '',
        fetal_heart_rate: '',
        notes: ''
    });
    
    // Child registration form
    const [childForm, setChildForm] = useState({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'Male',
        birth_weight: '',
        birth_height: '',
        blood_type: '',
        mother_phone: ''
    });

    // Search patient by phone
    const searchPatient = async () => {
        if (!searchPhone) return;
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/patients/search/by-phone/${searchPhone}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setPatients(data);
                if (data.length === 0) {
                    showMessage('No patient found with this phone number', 'error');
                }
            } else {
                showMessage('Patient not found', 'error');
            }
        } catch (error) {
            showMessage('Error searching patient', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Register pregnancy
    const registerPregnancy = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/pregnancy/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: parseInt(pregnancyForm.patient_id),
                    lmp: pregnancyForm.lmp,
                    parity: parseInt(pregnancyForm.parity),
                    gravida: parseInt(pregnancyForm.gravida),
                    is_high_risk: pregnancyForm.is_high_risk,
                    risk_factors: pregnancyForm.risk_factors
                })
            });
            
            const data = await response.json();
            if (response.ok) {
                showMessage(`Pregnancy registered! EDD: ${data.edd}`, 'success');
                setPregnancyForm({ patient_id: '', lmp: '', parity: 0, gravida: 1, is_high_risk: false, risk_factors: '' });
                setSelectedPatient(null);
                setPatients([]);
                setSearchPhone('');
            } else {
                showMessage(data.detail || 'Registration failed', 'error');
            }
        } catch (error) {
            showMessage('Error: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Record ANC visit
    const recordANCVisit = async () => {
        if (!ancForm.pregnancy_id || !ancForm.visit_week) {
            showMessage('Please enter Pregnancy ID and Visit Week', 'error');
            return;
        }
        
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/anc/visit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    pregnancy_id: parseInt(ancForm.pregnancy_id),
                    visit_week: parseInt(ancForm.visit_week),
                    weight: ancForm.weight ? parseFloat(ancForm.weight) : null,
                    blood_pressure_systolic: ancForm.blood_pressure_systolic ? parseInt(ancForm.blood_pressure_systolic) : null,
                    blood_pressure_diastolic: ancForm.blood_pressure_diastolic ? parseInt(ancForm.blood_pressure_diastolic) : null,
                    fundal_height: ancForm.fundal_height ? parseFloat(ancForm.fundal_height) : null,
                    fetal_heart_rate: ancForm.fetal_heart_rate ? parseInt(ancForm.fetal_heart_rate) : null,
                    notes: ancForm.notes
                })
            });
            
            const data = await response.json();
            if (response.ok) {
                showMessage('ANC visit recorded successfully!', 'success');
                setAncForm({
                    pregnancy_id: '',
                    visit_week: '',
                    weight: '',
                    blood_pressure_systolic: '',
                    blood_pressure_diastolic: '',
                    fundal_height: '',
                    fetal_heart_rate: '',
                    notes: ''
                });
            } else {
                showMessage(data.detail || 'Failed to record ANC visit', 'error');
            }
        } catch (error) {
            showMessage('Error: ' + error.message, 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Register child
    const registerChild = async () => {
        if (!childForm.first_name || !childForm.last_name || !childForm.date_of_birth || !childForm.mother_phone) {
            showMessage('Please fill all required fields', 'error');
            return;
        }
        
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/maternal/child/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(childForm)
            });
            
            const data = await response.json();
            if (response.ok) {
                showMessage(`Child registered successfully! ID: ${data.id}`, 'success');
                setChildForm({
                    first_name: '',
                    last_name: '',
                    date_of_birth: '',
                    gender: 'Male',
                    birth_weight: '',
                    birth_height: '',
                    blood_type: '',
                    mother_phone: ''
                });
            } else {
                showMessage(data.detail || 'Registration failed', 'error');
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
        checkbox: { marginRight: '10px' },
        button: { background: '#0ea5e9', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px' },
        buttonDisabled: { background: '#94a3b8', cursor: 'not-allowed' },
        searchResult: { marginTop: '10px', padding: '10px', background: '#f0fdf4', borderRadius: '8px', maxHeight: '200px', overflowY: 'auto' },
        grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
        resultItem: { padding: '10px', borderBottom: '1px solid #ddd', cursor: 'pointer', transition: 'background 0.3s' },
        resultItemHover: { background: '#e0f2fe' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'register' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('register')}>Register Pregnancy</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'anc' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('anc')}>Record ANC Visit</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'child' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('child')}>Register Child</button>
            </div>

            {/* Register Pregnancy Tab */}
            {activeTab === 'register' && (
                <div style={styles.card}>
                    <h3>📝 Register New Pregnancy</h3>
                    
                    {/* Search Patient */}
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Search Patient by Phone:</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input 
                                type="tel" 
                                style={styles.input} 
                                value={searchPhone} 
                                onChange={(e) => setSearchPhone(e.target.value)} 
                                placeholder="254700000000" 
                            />
                            <button onClick={searchPatient} style={styles.button} disabled={isLoading}>
                                {isLoading ? 'Searching...' : 'Search'}
                            </button>
                        </div>
                    </div>
                    
                    {/* Patient Search Results */}
                    {patients.length > 0 && (
                        <div style={styles.searchResult}>
                            <h4>Select Patient:</h4>
                            {patients.map(patient => (
                                <div 
                                    key={patient.id} 
                                    style={styles.resultItem}
                                    onMouseEnter={(e) => e.target.style.background = '#e0f2fe'}
                                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                    onClick={() => {
                                        setSelectedPatient(patient);
                                        setPregnancyForm({ ...pregnancyForm, patient_id: patient.id });
                                        setSearchPhone('');
                                        setPatients([]);
                                        showMessage(`Selected: ${patient.first_name} ${patient.last_name}`, 'success');
                                    }}
                                >
                                    <strong>{patient.first_name} {patient.last_name}</strong> - MRN: {patient.mrn} - Phone: {patient.phone}
                                </div>
                            ))}
                        </div>
                    )}
                    
                    {/* Pregnancy Form */}
                    {selectedPatient && (
                        <form onSubmit={registerPregnancy}>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Patient:</label>
                                <input type="text" style={styles.input} value={`${selectedPatient.first_name} ${selectedPatient.last_name} (MRN: ${selectedPatient.mrn})`} disabled />
                            </div>
                            
                            <div style={styles.grid2}>
                                <div style={styles.formGroup}>
                                    <label style={styles.label}>Last Menstrual Period (LMP):</label>
                                    <input type="date" style={styles.input} value={pregnancyForm.lmp} onChange={(e) => setPregnancyForm({...pregnancyForm, lmp: e.target.value})} required />
                                </div>
                                <div style={styles.formGroup}>
                                    <label style={styles.label}>Parity (Previous pregnancies):</label>
                                    <input type="number" style={styles.input} value={pregnancyForm.parity} onChange={(e) => setPregnancyForm({...pregnancyForm, parity: e.target.value})} />
                                </div>
                            </div>
                            
                            <div style={styles.grid2}>
                                <div style={styles.formGroup}>
                                    <label style={styles.label}>Gravida (Total pregnancies):</label>
                                    <input type="number" style={styles.input} value={pregnancyForm.gravida} onChange={(e) => setPregnancyForm({...pregnancyForm, gravida: e.target.value})} />
                                </div>
                                <div style={styles.formGroup}>
                                    <label style={styles.label}>
                                        <input type="checkbox" style={styles.checkbox} checked={pregnancyForm.is_high_risk} onChange={(e) => setPregnancyForm({...pregnancyForm, is_high_risk: e.target.checked})} />
                                        High Risk Pregnancy
                                    </label>
                                </div>
                            </div>
                            
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Risk Factors:</label>
                                <textarea style={styles.input} rows="3" value={pregnancyForm.risk_factors} onChange={(e) => setPregnancyForm({...pregnancyForm, risk_factors: e.target.value})} placeholder="e.g., hypertension, diabetes, previous C-section"></textarea>
                            </div>
                            
                            <button type="submit" style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                                {isLoading ? 'Registering...' : 'Register Pregnancy'}
                            </button>
                        </form>
                    )}
                    
                    {!selectedPatient && patients.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                            🔍 Search for a patient by phone number to register a pregnancy
                        </div>
                    )}
                </div>
            )}

            {/* Record ANC Visit Tab */}
            {activeTab === 'anc' && (
                <div style={styles.card}>
                    <h3>📋 Record ANC Visit</h3>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Pregnancy ID:</label>
                            <input type="number" style={styles.input} value={ancForm.pregnancy_id} onChange={(e) => setAncForm({...ancForm, pregnancy_id: e.target.value})} placeholder="Enter Pregnancy ID" />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Visit Week:</label>
                            <input type="number" style={styles.input} value={ancForm.visit_week} onChange={(e) => setAncForm({...ancForm, visit_week: e.target.value})} placeholder="e.g., 16, 24, 32" />
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Weight (kg):</label>
                            <input type="number" step="0.1" style={styles.input} value={ancForm.weight} onChange={(e) => setAncForm({...ancForm, weight: e.target.value})} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Blood Pressure:</label>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <input type="number" style={{ ...styles.input, width: '50%' }} placeholder="Systolic" value={ancForm.blood_pressure_systolic} onChange={(e) => setAncForm({...ancForm, blood_pressure_systolic: e.target.value})} />
                                <input type="number" style={{ ...styles.input, width: '50%' }} placeholder="Diastolic" value={ancForm.blood_pressure_diastolic} onChange={(e) => setAncForm({...ancForm, blood_pressure_diastolic: e.target.value})} />
                            </div>
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Fundal Height (cm):</label>
                            <input type="number" step="0.1" style={styles.input} value={ancForm.fundal_height} onChange={(e) => setAncForm({...ancForm, fundal_height: e.target.value})} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Fetal Heart Rate (bpm):</label>
                            <input type="number" style={styles.input} value={ancForm.fetal_heart_rate} onChange={(e) => setAncForm({...ancForm, fetal_heart_rate: e.target.value})} />
                        </div>
                    </div>
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Notes:</label>
                        <textarea style={styles.input} rows="3" value={ancForm.notes} onChange={(e) => setAncForm({...ancForm, notes: e.target.value})} placeholder="Additional observations..."></textarea>
                    </div>
                    <button onClick={recordANCVisit} style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                        {isLoading ? 'Recording...' : 'Record ANC Visit'}
                    </button>
                </div>
            )}

            {/* Register Child Tab */}
            {activeTab === 'child' && (
                <div style={styles.card}>
                    <h3>👶 Register Newborn Child</h3>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>First Name:</label>
                            <input type="text" style={styles.input} value={childForm.first_name} onChange={(e) => setChildForm({...childForm, first_name: e.target.value})} required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Last Name:</label>
                            <input type="text" style={styles.input} value={childForm.last_name} onChange={(e) => setChildForm({...childForm, last_name: e.target.value})} required />
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Date of Birth:</label>
                            <input type="date" style={styles.input} value={childForm.date_of_birth} onChange={(e) => setChildForm({...childForm, date_of_birth: e.target.value})} required />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Gender:</label>
                            <select style={styles.select} value={childForm.gender} onChange={(e) => setChildForm({...childForm, gender: e.target.value})}>
                                <option>Male</option>
                                <option>Female</option>
                            </select>
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Birth Weight (kg):</label>
                            <input type="number" step="0.01" style={styles.input} value={childForm.birth_weight} onChange={(e) => setChildForm({...childForm, birth_weight: e.target.value})} />
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Birth Height (cm):</label>
                            <input type="number" step="0.1" style={styles.input} value={childForm.birth_height} onChange={(e) => setChildForm({...childForm, birth_height: e.target.value})} />
                        </div>
                    </div>
                    <div style={styles.grid2}>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Blood Type:</label>
                            <select style={styles.select} value={childForm.blood_type} onChange={(e) => setChildForm({...childForm, blood_type: e.target.value})}>
                                <option value="">Select</option>
                                <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
                                <option>AB+</option><option>AB-</option><option>O+</option><option>O-</option>
                            </select>
                        </div>
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Mother's Phone Number:</label>
                            <input type="tel" style={styles.input} value={childForm.mother_phone} onChange={(e) => setChildForm({...childForm, mother_phone: e.target.value})} required />
                        </div>
                    </div>
                    <button onClick={registerChild} style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                        {isLoading ? 'Registering...' : 'Register Child'}
                    </button>
                </div>
            )}
        </div>
    );
}

export default MaternalHealth;