import React from 'react';

const ConfirmDialog = ({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel', type = 'warning' }) => {
    if (!isOpen) return null;

    const typeColors = {
        warning: { border: '#f59e0b', button: '#f59e0b', buttonHover: '#d97706' },
        danger: { border: '#ef4444', button: '#ef4444', buttonHover: '#dc2626' },
        info: { border: '#0ea5e9', button: '#0ea5e9', buttonHover: '#0284c7' },
        success: { border: '#10b981', button: '#10b981', buttonHover: '#059669' }
    };

    const color = typeColors[type] || typeColors.warning;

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
            zIndex: 10000,
            animation: 'fadeIn 0.2s ease'
        },
        dialog: {
            background: 'white',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '450px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            overflow: 'hidden',
            animation: 'slideIn 0.2s ease'
        },
        header: {
            padding: '20px 20px 0 20px',
            borderBottom: `3px solid ${color.border}`
        },
        title: {
            margin: 0,
            fontSize: '18px',
            fontWeight: '600',
            color: '#1e293b'
        },
        content: {
            padding: '20px'
        },
        message: {
            margin: 0,
            fontSize: '14px',
            color: '#64748b',
            lineHeight: '1.5'
        },
        footer: {
            padding: '15px 20px',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0'
        },
        confirmButton: {
            padding: '8px 16px',
            background: color.button,
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'background 0.2s'
        },
        cancelButton: {
            padding: '8px 16px',
            background: '#e2e8f0',
            color: '#1e293b',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '500',
            transition: 'background 0.2s'
        }
    };

    const handleConfirm = () => {
        onConfirm();
    };

    const handleCancel = () => {
        onCancel();
    };

    return (
        <div style={styles.overlay} onClick={handleCancel}>
            <div style={styles.dialog} onClick={(e) => e.stopPropagation()}>
                <div style={styles.header}>
                    <h3 style={styles.title}>{title}</h3>
                </div>
                <div style={styles.content}>
                    <p style={styles.message}>{message}</p>
                </div>
                <div style={styles.footer}>
                    <button
                        style={styles.cancelButton}
                        onClick={handleCancel}
                        onMouseEnter={(e) => e.target.style.background = '#cbd5e1'}
                        onMouseLeave={(e) => e.target.style.background = '#e2e8f0'}
                    >
                        {cancelText}
                    </button>
                    <button
                        style={styles.confirmButton}
                        onClick={handleConfirm}
                        onMouseEnter={(e) => e.target.style.background = color.buttonHover}
                        onMouseLeave={(e) => e.target.style.background = color.button}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
            <style>
                {`
                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }
                    @keyframes slideIn {
                        from { transform: translateY(-20px); opacity: 0; }
                        to { transform: translateY(0); opacity: 1; }
                    }
                `}
            </style>
        </div>
    );
};

export default ConfirmDialog;