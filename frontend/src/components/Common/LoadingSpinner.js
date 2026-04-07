import React from 'react';

const LoadingSpinner = ({ size = 'medium', text = null, fullPage = false }) => {
    const sizes = {
        small: { width: '24px', height: '24px', borderWidth: '2px' },
        medium: { width: '40px', height: '40px', borderWidth: '3px' },
        large: { width: '60px', height: '60px', borderWidth: '4px' }
    };

    const spinnerStyle = {
        width: sizes[size].width,
        height: sizes[size].height,
        border: `${sizes[size].borderWidth} solid #e2e8f0`,
        borderTop: `${sizes[size].borderWidth} solid #0ea5e9`,
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite'
    };

    const containerStyle = {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        ...(fullPage && {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(255, 255, 255, 0.9)',
            zIndex: 9999
        })
    };

    return (
        <div style={containerStyle}>
            <div style={spinnerStyle} />
            {text && (
                <p style={{ marginTop: '15px', color: '#64748b', fontSize: '14px' }}>
                    {text}
                </p>
            )}
            <style>
                {`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                `}
            </style>
        </div>
    );
};

export default LoadingSpinner;