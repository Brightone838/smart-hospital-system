import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { t } from '../../utils/translations';

const API_URL = 'http://localhost:8080';

const TwoFactorSetup = ({ token, onSetupComplete }) => {
    const { language } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState('init');
    const [secret, setSecret] = useState('');
    const [qrCode, setQrCode] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [backupCodes, setBackupCodes] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (step === 'init') {
            setup2FA();
        }
    }, [step]);

    const setup2FA = async () => {
        setIsLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_URL}/auth/setup-2fa`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setSecret(data.secret);
                setQrCode(data.uri);
                setStep('verify');
            } else {
                setError('Failed to setup 2FA');
            }
        } catch (error) {
            setError('Error setting up 2FA');
        } finally {
            setIsLoading(false);
        }
    };

    const verifyAndEnable = async () => {
        if (!verificationCode || verificationCode.length !== 6) {
            setError('Please enter a valid 6-digit code');
            return;
        }

        setIsLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_URL}/auth/enable-2fa?code=${verificationCode}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                setBackupCodes(data.backup_codes || []);
                setStep('complete');
                onSetupComplete && onSetupComplete();
            } else {
                const errorData = await response.json();
                setError(errorData.detail || 'Invalid verification code');
            }
        } catch (error) {
            setError('Error verifying code');
        } finally {
            setIsLoading(false);
        }
    };

    const copyBackupCodes = () => {
        const codesText = backupCodes.join('\n');
        navigator.clipboard.writeText(codesText);
        alert(t(language, 'codes_copied') || 'Backup codes copied to clipboard!');
    };

    const styles = {
        container: {
            background: 'var(--bg-secondary)',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '500px',
            margin: '0 auto'
        },
        title: {
            fontSize: '20px',
            fontWeight: '600',
            marginBottom: '20px',
            color: 'var(--text-primary)',
            textAlign: 'center'
        },
        qrContainer: {
            textAlign: 'center',
            marginBottom: '20px',
            padding: '20px',
            background: 'white',
            borderRadius: '12px'
        },
        qrImage: {
            maxWidth: '200px',
            height: 'auto'
        },
        secretText: {
            textAlign: 'center',
            marginBottom: '20px',
            padding: '10px',
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '14px',
            wordBreak: 'break-all'
        },
        input: {
            width: '100%',
            padding: '12px',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            fontSize: '16px',
            textAlign: 'center',
            marginBottom: '16px',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)'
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
            transition: 'background 0.2s'
        },
        buttonDisabled: {
            background: '#94a3b8',
            cursor: 'not-allowed'
        },
        error: {
            background: '#fee2e2',
            color: '#991b1b',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '14px'
        },
        success: {
            background: '#d1fae5',
            color: '#065f46',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '14px',
            textAlign: 'center'
        },
        backupCodesContainer: {
            background: 'var(--bg-primary)',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '16px'
        },
        backupCodesGrid: {
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '8px',
            marginTop: '12px'
        },
        backupCode: {
            fontFamily: 'monospace',
            fontSize: '14px',
            padding: '8px',
            background: 'var(--gray-100)',
            borderRadius: '6px',
            textAlign: 'center'
        },
        warning: {
            fontSize: '12px',
            color: 'var(--text-secondary)',
            textAlign: 'center',
            marginTop: '16px'
        }
    };

    if (step === 'init' && isLoading) {
        return (
            <div style={styles.container}>
                <div style={styles.title}>🔐 {t(language, 'setting_up_2fa') || 'Setting up 2FA...'}</div>
                <div className="loading-spinner" style={{ margin: '20px auto' }}></div>
            </div>
        );
    }

    if (step === 'verify') {
        return (
            <div style={styles.container}>
                <h3 style={styles.title}>🔐 {t(language, 'setup_two_factor_auth') || 'Setup Two-Factor Authentication'}</h3>
                
                {error && <div style={styles.error}>{error}</div>}
                
                <div style={styles.qrContainer}>
                    <img 
                        src={qrCode} 
                        alt="QR Code" 
                        style={styles.qrImage}
                        onError={(e) => { e.target.style.display = 'none'; }}
                    />
                </div>
                
                <div style={styles.secretText}>
                    {t(language, 'manual_entry') || 'Manual entry code'}: {secret}
                </div>
                
                <p style={{ marginBottom: '16px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    {t(language, 'scan_qr_instruction') || 'Scan the QR code with Google Authenticator or enter the code manually'}
                </p>
                
                <input
                    type="text"
                    style={styles.input}
                    placeholder={t(language, 'enter_6_digit_code') || 'Enter 6-digit code'}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    maxLength="6"
                />
                
                <button 
                    style={{ ...styles.button, ...(isLoading ? styles.buttonDisabled : {}) }}
                    onClick={verifyAndEnable}
                    disabled={isLoading}
                >
                    {isLoading ? t(language, 'verifying') || 'Verifying...' : t(language, 'verify_and_enable') || 'Verify & Enable'}
                </button>
            </div>
        );
    }

    if (step === 'complete') {
        return (
            <div style={styles.container}>
                <div style={styles.success}>
                    ✅ {t(language, '2fa_enabled_successfully') || '2FA enabled successfully!'}
                </div>
                
                <h4 style={{ marginBottom: '12px' }}>{t(language, 'backup_codes') || 'Backup Codes'}</h4>
                <p style={{ fontSize: '13px', marginBottom: '16px', color: 'var(--text-secondary)' }}>
                    {t(language, 'save_backup_codes') || 'Save these backup codes in a safe place. Each code can be used only once.'}
                </p>
                
                <div style={styles.backupCodesContainer}>
                    <div style={styles.backupCodesGrid}>
                        {backupCodes.map((code, idx) => (
                            <div key={idx} style={styles.backupCode}>{code}</div>
                        ))}
                    </div>
                </div>
                
                <button style={styles.button} onClick={copyBackupCodes}>
                    📋 {t(language, 'copy_backup_codes') || 'Copy Backup Codes'}
                </button>
                
                <div style={styles.warning}>
                    ⚠️ {t(language, 'backup_codes_warning') || 'Without backup codes, you will lose access to your account if you lose your phone.'}
                </div>
            </div>
        );
    }

    return null;
};

export default TwoFactorSetup;