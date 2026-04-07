import React, { useState, useEffect } from 'react';

const API_URL = 'http://localhost:8080';

function AppointmentBooking({ token, showMessage }) {
    const [activeTab, setActiveTab] = useState('book');
    const [patients, setPatients] = useState([]);
    const [searchPhone, setSearchPhone] = useState('');
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [availableSlots, setAvailableSlots] = useState([]);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [symptoms, setSymptoms] = useState('');
    const [department, setDepartment] = useState('General');
    const [appointmentType, setAppointmentType] = useState('Checkup');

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

    // Fetch doctors (users with role doctor)
    const fetchDoctors = async () => {
        try {
            const response = await fetch(`${API_URL}/users?role=doctor`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setDoctors(data);
            } else {
                // Fallback: use admin as doctor
                setDoctors([{ id: 1, full_name: 'Dr. Admin' }]);
            }
        } catch (error) {
            console.error('Error fetching doctors:', error);
            setDoctors([{ id: 1, full_name: 'Dr. Admin' }]);
        }
    };

    // Fetch available slots
    const fetchAvailableSlots = async () => {
        if (!selectedDoctor || !selectedDate) {
            showMessage('Select doctor and date first', 'error');
            return;
        }
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/appointments/available-slots/${selectedDoctor}?appointment_date=${selectedDate}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setAvailableSlots(data.slots || []);
                if (data.slots?.length === 0) {
                    showMessage('No available slots on this date', 'info');
                }
            } else {
                showMessage('Failed to load available slots', 'error');
            }
        } catch (error) {
            showMessage('Error loading slots', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Book appointment
    const bookAppointment = async () => {
        if (!selectedPatient || !selectedDoctor || !selectedDate || !selectedSlot) {
            showMessage('Please complete all fields', 'error');
            return;
        }

        const appointmentDateTime = `${selectedDate}T${selectedSlot.start_time}:00`;

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/appointments/book`, {
                method: 'POST',
                headers: {
                    'Content-Type': application/json,
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: selectedPatient.id,
                    doctor_id: parseInt(selectedDoctor),
                    department: department,
                    appointment_type: appointmentType,
                    appointment_date: appointmentDateTime,
                    duration_minutes: 30,
                    symptoms: symptoms
                })
            });

            const data = await response.json();
            if (response.ok) {
                showMessage(`Appointment booked for ${data.appointment_date}`, 'success');
                // Reset form
                setSelectedSlot(null);
                setSymptoms('');
                fetchAppointments();
            } else {
                showMessage(data.detail || 'Booking failed', 'error');
            }
        } catch (error) {
            showMessage('Error booking appointment', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    // Fetch user appointments
    const fetchAppointments = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/appointments/upcoming?days=30`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setAppointments(data);
            }
        } catch (error) {
            console.error('Error fetching appointments:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Cancel appointment
    const cancelAppointment = async (appointmentId) => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/appointments/${appointmentId}/cancel?reason=Patient+cancelled`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                showMessage('Appointment cancelled', 'success');
                fetchAppointments();
            } else {
                showMessage('Failed to cancel', 'error');
            }
        } catch (error) {
            showMessage('Error cancelling appointment', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchDoctors();
        fetchAppointments();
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
        buttonDisabled: { background: '#94a3b8', cursor: 'not-allowed' },
        slotGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '10px', marginTop: '10px' },
        slotButton: { padding: '10px', background: '#e0f2fe', border: 'none', borderRadius: '8px', cursor: 'pointer' },
        slotSelected: { background: '#0ea5e9', color: 'white' },
        table: { width: '100%', borderCollapse: 'collapse' },
        th: { padding: '12px', textAlign: 'left', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' },
        td: { padding: '12px', borderBottom: '1px solid #e2e8f0' },
        searchResult: { marginTop: '10px', padding: '10px', background: '#f0fdf4', borderRadius: '8px', maxHeight: '200px', overflowY: 'auto' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'book' ? styles.activeTab : styles.inactiveTab) }} onClick={() => setActiveTab('book')}>Book Appointment</button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'upcoming' ? styles.activeTab : styles.inactiveTab) }} onClick={() => { setActiveTab('upcoming'); fetchAppointments(); }}>My Appointments</button>
            </div>

            {/* Book Appointment Tab */}
            {activeTab === 'book' && (
                <div style={styles.card}>
                    <h3>📅 Book New Appointment</h3>

                    {/* Step 1: Find Patient */}
                    <div style={styles.formGroup}>
                        <label style={styles.label}>Step 1: Find Patient by Phone</label>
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

                    {/* Step 2: Select Doctor */}
                    {selectedPatient && (
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Step 2: Select Doctor</label>
                            <select style={styles.select} value={selectedDoctor || ''} onChange={(e) => setSelectedDoctor(e.target.value)}>
                                <option value="">Select Doctor</option>
                                {doctors.map(doc => (
                                    <option key={doc.id} value={doc.id}>Dr. {doc.full_name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Step 3: Select Date */}
                    {selectedDoctor && (
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Step 3: Select Date</label>
                            <input type="date" style={styles.input} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                            <button onClick={fetchAvailableSlots} style={{ ...styles.button, marginTop: '10px' }} disabled={isLoading}>Check Available Slots</button>
                        </div>
                    )}

                    {/* Step 4: Select Time Slot */}
                    {availableSlots.length > 0 && (
                        <div style={styles.formGroup}>
                            <label style={styles.label}>Step 4: Select Time Slot</label>
                            <div style={styles.slotGrid}>
                                {availableSlots.map((slot, idx) => (
                                    <button key={idx} style={{ ...styles.slotButton, ...(selectedSlot === slot ? styles.slotSelected : {}) }} onClick={() => setSelectedSlot(slot)}>
                                        {slot.start_time} - {slot.end_time}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Step 5: Appointment Details */}
                    {selectedSlot && (
                        <>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Department</label>
                                <select style={styles.select} value={department} onChange={(e) => setDepartment(e.target.value)}>
                                    <option>General</option>
                                    <option>ANC</option>
                                    <option>Vaccination</option>
                                    <option>Lab</option>
                                    <option>Radiology</option>
                                </select>
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Appointment Type</label>
                                <select style={styles.select} value={appointmentType} onChange={(e) => setAppointmentType(e.target.value)}>
                                    <option>Checkup</option>
                                    <option>Follow-up</option>
                                    <option>Consultation</option>
                                    <option>Emergency</option>
                                </select>
                            </div>
                            <div style={styles.formGroup}>
                                <label style={styles.label}>Symptoms / Reason</label>
                                <textarea style={styles.input} rows="3" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} placeholder="Describe symptoms or reason for visit"></textarea>
                            </div>
                            <button onClick={bookAppointment} style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }} disabled={isLoading}>
                                {isLoading ? 'Booking...' : 'Confirm Appointment'}
                            </button>
                        </>
                    )}
                </div>
            )}

            {/* Upcoming Appointments Tab */}
            {activeTab === 'upcoming' && (
                <div style={styles.card}>
                    <h3>📋 My Upcoming Appointments</h3>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>Date & Time</th>
                                <th style={styles.th}>Patient</th>
                                <th style={styles.th}>Doctor</th>
                                <th style={styles.th}>Department</th>
                                <th style={styles.th}>Status</th>
                                <th style={styles.th}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {appointments.map(apt => (
                                <tr key={apt.id}>
                                    <td style={styles.td}>{new Date(apt.appointment_date).toLocaleString()}</td>
                                    <td style={styles.td}>{apt.patient_name}</td>
                                    <td style={styles.td}>Dr. {apt.doctor_name}</td>
                                    <td style={styles.td}>{apt.department}</td>
                                    <td style={styles.td}>{apt.status}</td>
                                    <td style={styles.td}>
                                        {apt.status === 'scheduled' && (
                                            <button onClick={() => cancelAppointment(apt.id)} style={{ background: '#ef4444', color: 'white', padding: '5px 10px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Cancel</button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {appointments.length === 0 && (
                                <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px' }}>No upcoming appointments</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default AppointmentBooking;