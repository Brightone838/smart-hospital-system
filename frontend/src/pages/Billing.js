import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { t } from '../utils/translations';
import LoadingSpinner from '../components/Common/LoadingSpinner';

const API_URL = 'http://localhost:8080';

const Billing = ({ token, showMessage }) => {
    const { language } = useLanguage();
    const [activeTab, setActiveTab] = useState('invoices');
    const [invoices, setInvoices] = useState([]);
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        items: [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
        insurance_cover: 0,
        payment_method: 'cash'
    });

    useEffect(() => {
        fetchInvoices();
    }, []);

    const fetchInvoices = async () => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/billing/invoices`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setInvoices(data);
            }
        } catch (error) {
            console.error('Error fetching invoices:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const searchPatient = async (phone) => {
        try {
            const response = await fetch(`${API_URL}/patients/search/by-phone/${phone}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                if (data.length > 0) {
                    setSelectedPatient(data[0]);
                    showMessage(t(language, 'patient_found') || 'Patient found', 'success');
                } else {
                    showMessage(t(language, 'patient_not_found') || 'Patient not found', 'error');
                }
            }
        } catch (error) {
            showMessage(t(language, 'search_failed') || 'Search failed', 'error');
        }
    };

    const addInvoiceItem = () => {
        setFormData({
            ...formData,
            items: [...formData.items, { description: '', quantity: 1, unit_price: 0, amount: 0 }]
        });
    };

    const removeInvoiceItem = (index) => {
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData({ ...formData, items: newItems });
    };

    const updateInvoiceItem = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index][field] = value;
        if (field === 'quantity' || field === 'unit_price') {
            newItems[index].amount = newItems[index].quantity * newItems[index].unit_price;
        }
        setFormData({ ...formData, items: newItems });
    };

    const calculateSubtotal = () => {
        return formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
    };

    const calculateTotal = () => {
        return calculateSubtotal() - (formData.insurance_cover || 0);
    };

    const createInvoice = async () => {
        if (!selectedPatient) {
            showMessage(t(language, 'select_patient') || 'Please select a patient', 'error');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/billing/invoices`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patient_id: selectedPatient.id,
                    items: formData.items,
                    total_amount: calculateSubtotal(),
                    insurance_cover: formData.insurance_cover,
                    payment_method: formData.payment_method
                })
            });
            if (response.ok) {
                showMessage(t(language, 'invoice_created') || 'Invoice created successfully', 'success');
                setShowForm(false);
                setSelectedPatient(null);
                setFormData({
                    items: [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
                    insurance_cover: 0,
                    payment_method: 'cash'
                });
                fetchInvoices();
            } else {
                const error = await response.json();
                showMessage(error.detail || t(language, 'creation_failed') || 'Creation failed', 'error');
            }
        } catch (error) {
            showMessage(t(language, 'network_error') || 'Network error', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const payInvoice = async (invoiceId) => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_URL}/clinical/billing/invoices/${invoiceId}/pay?payment_method=cash`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                showMessage(t(language, 'payment_successful') || 'Payment successful', 'success');
                fetchInvoices();
            } else {
                showMessage(t(language, 'payment_failed') || 'Payment failed', 'error');
            }
        } catch (error) {
            showMessage(t(language, 'network_error') || 'Network error', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'paid': return '#10b981';
            case 'pending': return '#f59e0b';
            case 'overdue': return '#ef4444';
            default: return '#64748b';
        }
    };

    const getStatusBgColor = (status) => {
        switch (status) {
            case 'paid': return '#d1fae5';
            case 'pending': return '#fef3c7';
            case 'overdue': return '#fee2e2';
            default: return '#f1f5f9';
        }
    };

    const styles = {
        container: {
            padding: '20px'
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '24px'
        },
        title: {
            fontSize: '24px',
            fontWeight: '600',
            color: 'var(--text-primary)'
        },
        button: {
            padding: '10px 20px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
        },
        tabNav: {
            display: 'flex',
            gap: '10px',
            marginBottom: '20px',
            borderBottom: '1px solid var(--border-light)',
            paddingBottom: '10px'
        },
        tabButton: {
            padding: '10px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            borderRadius: '8px',
            transition: 'all 0.2s'
        },
        activeTab: {
            background: 'var(--primary)',
            color: 'white'
        },
        inactiveTab: {
            color: 'var(--text-secondary)'
        },
        card: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px'
        },
        formGroup: {
            marginBottom: '16px'
        },
        label: {
            display: 'block',
            fontSize: '13px',
            fontWeight: '500',
            marginBottom: '6px',
            color: 'var(--text-secondary)'
        },
        input: {
            width: '100%',
            padding: '10px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
        },
        searchContainer: {
            display: 'flex',
            gap: '12px',
            marginBottom: '16px'
        },
        itemRow: {
            display: 'grid',
            gridTemplateColumns: '3fr 1fr 1fr 1fr 0.5fr',
            gap: '12px',
            alignItems: 'center',
            marginBottom: '12px'
        },
        addButton: {
            padding: '8px 16px',
            background: 'var(--success)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            marginTop: '12px'
        },
        removeButton: {
            padding: '8px',
            background: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
        },
        summary: {
            marginTop: '20px',
            padding: '16px',
            background: 'var(--bg-primary)',
            borderRadius: '8px'
        },
        summaryRow: {
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: '8px'
        },
        totalRow: {
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '2px solid var(--border-light)',
            fontWeight: 'bold',
            fontSize: '18px'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse'
        },
        th: {
            padding: '12px',
            textAlign: 'left',
            borderBottom: '1px solid var(--border-light)',
            background: 'var(--bg-tertiary)'
        },
        td: {
            padding: '12px',
            borderBottom: '1px solid var(--border-light)'
        },
        statusBadge: {
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '500'
        },
        payButton: {
            padding: '6px 12px',
            background: '#10b981',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
        }
    };

    if (isLoading && invoices.length === 0 && activeTab === 'invoices') {
        return <LoadingSpinner />;
    }

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h1 style={styles.title}>💰 {t(language, 'billing') || 'Billing'}</h1>
                <button style={styles.button} onClick={() => { setShowForm(!showForm); setSelectedPatient(null); }}>
                    {showForm ? '← ' + (t(language, 'back') || 'Back') : '+ ' + (t(language, 'new_invoice') || 'New Invoice')}
                </button>
            </div>

            <div style={styles.tabNav}>
                <button style={{ ...styles.tabButton, ...(activeTab === 'invoices' ? styles.activeTab : styles.inactiveTab) }} onClick={() => { setActiveTab('invoices'); setShowForm(false); }}>
                    📋 {t(language, 'invoices') || 'Invoices'}
                </button>
                <button style={{ ...styles.tabButton, ...(activeTab === 'payments' ? styles.activeTab : styles.inactiveTab) }} onClick={() => { setActiveTab('payments'); setShowForm(false); }}>
                    💳 {t(language, 'payments') || 'Payments'}
                </button>
            </div>

            {activeTab === 'invoices' && !showForm && (
                <div style={styles.card}>
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.th}>#</th>
                                <th style={styles.th}>{t(language, 'patient') || 'Patient'}</th>
                                <th style={styles.th}>{t(language, 'invoice_number') || 'Invoice #'}</th>
                                <th style={styles.th}>{t(language, 'amount') || 'Amount'}</th>
                                <th style={styles.th}>{t(language, 'status') || 'Status'}</th>
                                <th style={styles.th}>{t(language, 'date') || 'Date'}</th>
                                <th style={styles.th}>{t(language, 'action') || 'Action'}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map(inv => (
                                <tr key={inv.id}>
                                    <td style={styles.td}>{inv.id}</td>
                                    <td style={styles.td}>{inv.patient_name}</td>
                                    <td style={styles.td}>{inv.invoice_number}</td>
                                    <td style={styles.td}>KES {inv.total_amount.toLocaleString()}</td>
                                    <td style={styles.td}>
                                        <span style={{
                                            ...styles.statusBadge,
                                            background: getStatusBgColor(inv.status),
                                            color: getStatusColor(inv.status)
                                        }}>
                                            {inv.status}
                                        </span>
                                    </td>
                                    <td style={styles.td}>{new Date(inv.created_date).toLocaleDateString()}</td>
                                    <td style={styles.td}>
                                        {inv.status === 'pending' && (
                                            <button style={styles.payButton} onClick={() => payInvoice(inv.id)}>
                                                {t(language, 'pay_now') || 'Pay Now'}
                                            </button>
                                        )}
                                        {inv.status === 'paid' && <span>✅</span>}
                                    </td>
                                </tr>
                            ))}
                            {invoices.length === 0 && (
                                <tr><td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>{t(language, 'no_invoices') || 'No invoices found'}</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'invoices' && showForm && (
                <div style={styles.card}>
                    <h3 style={{ marginBottom: '20px' }}>{t(language, 'create_invoice') || 'Create Invoice'}</h3>
                    
                    <div style={styles.searchContainer}>
                        <input type="tel" style={styles.input} placeholder={t(language, 'search_patient_by_phone') || 'Search patient by phone...'} id="patientPhone" />
                        <button style={styles.button} onClick={() => searchPatient(document.getElementById('patientPhone').value)}>
                            {t(language, 'search') || 'Search'}
                        </button>
                    </div>

                    {selectedPatient && (
                        <div style={{ background: '#d1fae5', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>
                            ✅ {t(language, 'patient') || 'Patient'}: {selectedPatient.first_name} {selectedPatient.last_name} (MRN: {selectedPatient.mrn})
                        </div>
                    )}

                    <div>
                        <h4>{t(language, 'invoice_items') || 'Invoice Items'}</h4>
                        {formData.items.map((item, idx) => (
                            <div key={idx} style={styles.itemRow}>
                                <input type="text" style={styles.input} placeholder={t(language, 'description') || 'Description'} value={item.description} onChange={(e) => updateInvoiceItem(idx, 'description', e.target.value)} />
                                <input type="number" style={styles.input} placeholder="Qty" value={item.quantity} onChange={(e) => updateInvoiceItem(idx, 'quantity', parseFloat(e.target.value))} />
                                <input type="number" style={styles.input} placeholder="Price" value={item.unit_price} onChange={(e) => updateInvoiceItem(idx, 'unit_price', parseFloat(e.target.value))} />
                                <input type="text" style={styles.input} value={item.amount} disabled />
                                <button style={styles.removeButton} onClick={() => removeInvoiceItem(idx)}>🗑️</button>
                            </div>
                        ))}
                        <button style={styles.addButton} onClick={addInvoiceItem}>+ {t(language, 'add_item') || 'Add Item'}</button>
                    </div>

                    <div style={styles.summary}>
                        <div style={styles.summaryRow}><span>{t(language, 'subtotal') || 'Subtotal'}:</span><span>KES {calculateSubtotal().toLocaleString()}</span></div>
                        <div style={styles.summaryRow}><span>{t(language, 'insurance_cover') || 'Insurance Cover'}:</span><input type="number" style={{ width: '150px', padding: '5px' }} value={formData.insurance_cover} onChange={(e) => setFormData({...formData, insurance_cover: parseFloat(e.target.value)})} /></div>
                        <div style={styles.totalRow}><span>{t(language, 'total_amount') || 'Total Amount'}:</span><span>KES {calculateTotal().toLocaleString()}</span></div>
                    </div>

                    <button style={{ ...styles.button, marginTop: '20px', width: '100%' }} onClick={createInvoice} disabled={isLoading}>
                        {isLoading ? t(language, 'creating') || 'Creating...' : t(language, 'create_invoice') || 'Create Invoice'}
                    </button>
                </div>
            )}

            {activeTab === 'payments' && (
                <div style={styles.card}>
                    <h3 style={{ marginBottom: '20px' }}>{t(language, 'payment_history') || 'Payment History'}</h3>
                    <table style={styles.table}>
                        <thead><tr><th style={styles.th}>#</th><th style={styles.th}>{t(language, 'patient') || 'Patient'}</th><th style={styles.th}>{t(language, 'invoice') || 'Invoice'}</th><th style={styles.th}>{t(language, 'amount') || 'Amount'}</th><th style={styles.th}>{t(language, 'method') || 'Method'}</th><th style={styles.th}>{t(language, 'date') || 'Date'}</th></tr></thead>
                        <tbody>
                            {invoices.filter(i => i.status === 'paid').map((inv, idx) => (
                                <tr key={inv.id}><td style={styles.td}>{idx+1}</td><td style={styles.td}>{inv.patient_name}</td><td style={styles.td}>{inv.invoice_number}</td><td style={styles.td}>KES {inv.total_amount.toLocaleString()}</td><td style={styles.td}>{inv.payment_method || 'cash'}</td><td style={styles.td}>{inv.payment_date ? new Date(inv.payment_date).toLocaleDateString() : '-'}</td></tr>
                            ))}
                            {invoices.filter(i => i.status === 'paid').length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>{t(language, 'no_payments') || 'No payments recorded'}</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Billing;