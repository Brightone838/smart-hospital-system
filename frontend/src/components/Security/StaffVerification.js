import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const StaffVerification = ({ token, onVerified, onCancel }) => {
    const { language } = useLanguage();
    const [step, setStep] = useState('request');
    const [phone, setPhone] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const requestCode = async () => {
        if (!phone) {
            setError(t(language, 'enter_phone') || 'Please enter your phone number');
            return;
        }

        setIsLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_URL}/security/staff/request-verification`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ phone })
            });
            if (response.ok) {
                setMessage(t(language, 'verification_code_sent') || 'Verification code sent to your phone');
                setStep('verify');
            } else {
                const data = await response.json();
                setError(data.detail || 'Failed to send verification code');
            }
        } catch (error) {
            setError('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const verifyCode = async () => {
        if (!verificationCode || verificationCode.length !== 6) {
            setError(t(language, 'enter_valid_code') || 'Please enter a valid 6-digit code');
            return;
        }

        setIsLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_URL}/security/staff/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ phone, code: verificationCode })
            });
            if (response.ok) {
                onVerified && onVerified();
            } else {
                const data = await response.json();
                setError(data.detail || 'Invalid verification code');
            }
        } catch (error) {
            setError('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const styles = {
        overlay: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
        },
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '16px',
            padding: '28px',
            width: '90%',
            maxWidth: '400px'
        },
        title: {
            fontSize: '20px',
            fontWeight: '600',
            marginBottom: '8px',
            color: 'var(--text-primary)',
            textAlign: 'center'
        },
        subtitle: {
            fontSize: '14px',
            color: 'var(--text-secondary)',
            textAlign: 'center',
            marginBottom: '24px'
        },
        input: {
            width: '100%',
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '16px',
            marginBottom: '16px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)',
            textAlign: 'center'
        },
        button: {
            width: '100%',
            padding: '12px',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '500',
            cursor: 'pointer',
            transition: 'background 0.2s',
            marginBottom: '12px'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        },
        cancelButton: {
            width: '100%',
            padding: '12px',
            background: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '16px',
            cursor: 'pointer'
        },
        error: {
            background: '#fee2e2',
            color: '#991b1b',
            padding: '10px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '13px',
            textAlign: 'center'
        },
        success: {
            background: '#d1fae5',
            color: '#065f46',
            padding: '10px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '13px',
            textAlign: 'center'
        },
        timer: {
            fontSize: '12px',
            color: 'var(--text-secondary)',
            textAlign: 'center',
            marginTop: '8px'
        }
    };

    return (
        <div style={styles.overlay} onClick={onCancel}>
            <div style={styles.container} onClick={(e) => e.stopPropagation()}>
                <h3 style={styles.title}>
                    🔐 {t(language, 'staff_verification') || 'Staff Verification'}
                </h3>
                <p style={styles.subtitle}>
                    {step === 'request' 
                        ? (t(language, 'verify_identity') || 'Verify your identity to continue')
                        : (t(language, 'enter_verification_code') || 'Enter the 6-digit code sent to your phone')}
                </p>

                {error && <div style={styles.error}>{error}</div>}
                {message && <div style={styles.success}>{message}</div>}

                {step === 'request' ? (
                    <>
                        <input
                            type="tel"
                            style={styles.input}
                            placeholder={t(language, 'phone_number') || 'Phone Number'}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                        <button 
                            style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                            onClick={requestCode}
                            disabled={isLoading}
                        >
                            {isLoading ? t(language, 'sending') || 'Sending...' : t(language, 'send_code') || 'Send Code'}
                        </button>
                    </>
                ) : (
                    <>
                        <input
                            type="text"
                            style={styles.input}
                            placeholder={t(language, 'verification_code') || '6-digit code'}
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)}
                            maxLength="6"
                        />
                        <button 
                            style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                            onClick={verifyCode}
                            disabled={isLoading}
                        >
                            {isLoading ? t(language, 'verifying') || 'Verifying...' : t(language, 'verify') || 'Verify'}
                        </button>
                        <button 
                            style={styles.cancelButton}
                            onClick={() => setStep('request')}
                        >
                            ← {t(language, 'back') || 'Back'}
                        </button>
                    </>
                )}

                <button style={styles.cancelButton} onClick={onCancel}>
                    {t(language, 'cancel') || 'Cancel'}
                </button>
            </div>
        </div>
    );
};

export default StaffVerification;