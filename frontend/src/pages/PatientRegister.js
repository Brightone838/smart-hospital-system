import React, { useState } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

function PatientRegister({ user, language }) {
    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        date_of_birth: '',
        gender: 'Male',
        phone: '',
        symptoms: ''
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await api.post('/api/patients/register', formData);
            toast.success(`Patient registered! MRN: ${response.data.mrn}`);
            setFormData({
                first_name: '',
                last_name: '',
                date_of_birth: '',
                gender: 'Male',
                phone: '',
                symptoms: ''
            });
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <nav className="navbar">
                <h1>🏥 Register Patient</h1>
                <div className="nav-links">
                    <a href="/">Dashboard</a>
                    <a href="/queue">Queue</a>
                </div>
            </nav>
            <div className="form-container">
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>First Name</label>
                        <input type="text" value={formData.first_name} onChange={(e) => setFormData({...formData, first_name: e.target.value})} required />
                    </div>
                    <div className="form-group">
                        <label>Last Name</label>
                        <input type="text" value={formData.last_name} onChange={(e) => setFormData({...formData, last_name: e.target.value})} required />
                    </div>
                    <div className="form-group">
                        <label>Date of Birth</label>
                        <input type="date" value={formData.date_of_birth} onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})} required />
                    </div>
                    <div className="form-group">
                        <label>Gender</label>
                        <select value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}>
                            <option>Male</option>
                            <option>Female</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Phone</label>
                        <input type="tel" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} required />
                    </div>
                    <div className="form-group">
                        <label>Symptoms (for AI Triage)</label>
                        <textarea value={formData.symptoms} onChange={(e) => setFormData({...formData, symptoms: e.target.value})} rows="3"></textarea>
                    </div>
                    <button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register Patient'}</button>
                </form>
            </div>
        </div>
    );
}

export default PatientRegister;