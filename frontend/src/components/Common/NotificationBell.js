import React, { useState, useEffect } from 'react';

const NotificationBell = ({ onNotificationClick }) => {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Sample notifications - in production, these would come from WebSocket
    useEffect(() => {
        // Simulate receiving notifications
        const demoNotifications = [
            { id: 1, message: 'New patient registered', time: '2 min ago', read: false, type: 'info' },
            { id: 2, message: 'Emergency patient in queue', time: '5 min ago', read: false, type: 'emergency' },
            { id: 3, message: 'Appointment reminder: John Doe at 10:00 AM', time: '1 hour ago', read: true, type: 'reminder' }
        ];
        setNotifications(demoNotifications);
        setUnreadCount(demoNotifications.filter(n => !n.read).length);
    }, []);

    const handleBellClick = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            // Mark all as read when opening
            setNotifications(notifications.map(n => ({ ...n, read: true })));
            setUnreadCount(0);
        }
    };

    const handleNotificationClick = (notification) => {
        if (onNotificationClick) {
            onNotificationClick(notification);
        }
        setIsOpen(false);
    };

    const getTypeColor = (type) => {
        switch (type) {
            case 'emergency': return '#ef4444';
            case 'reminder': return '#f59e0b';
            case 'success': return '#10b981';
            default: return '#0ea5e9';
        }
    };

    const styles = {
        container: {
            position: 'relative',
            display: 'inline-block'
        },
        bellButton: {
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: '20px',
            position: 'relative',
            padding: '8px',
            borderRadius: '50%',
            transition: 'background 0.2s'
        },
        badge: {
            position: 'absolute',
            top: '0',
            right: '0',
            background: '#ef4444',
            color: 'white',
            fontSize: '10px',
            fontWeight: 'bold',
            borderRadius: '50%',
            width: '16px',
            height: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        },
        dropdown: {
            position: 'absolute',
            top: '45px',
            right: '0',
            width: '320px',
            background: 'white',
            borderRadius: '8px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            zIndex: 1000,
            overflow: 'hidden'
        },
        header: {
            padding: '12px 16px',
            borderBottom: '1px solid #e2e8f0',
            fontWeight: 'bold',
            fontSize: '14px',
            color: '#1e293b'
        },
        notificationList: {
            maxHeight: '400px',
            overflowY: 'auto'
        },
        notificationItem: {
            padding: '12px 16px',
            borderBottom: '1px solid #e2e8f0',
            cursor: 'pointer',
            transition: 'background 0.2s'
        },
        notificationMessage: {
            fontSize: '13px',
            color: '#1e293b',
            marginBottom: '4px'
        },
        notificationTime: {
            fontSize: '11px',
            color: '#94a3b8'
        },
        emptyState: {
            padding: '30px',
            textAlign: 'center',
            color: '#94a3b8',
            fontSize: '13px'
        }
    };

    return (
        <div style={styles.container}>
            <button
                style={styles.bellButton}
                onClick={handleBellClick}
                onMouseEnter={(e) => e.target.style.background = '#f1f5f9'}
                onMouseLeave={(e) => e.target.style.background = 'none'}
            >
                🔔
                {unreadCount > 0 && (
                    <span style={styles.badge}>{unreadCount}</span>
                )}
            </button>
            {isOpen && (
                <div style={styles.dropdown}>
                    <div style={styles.header}>Notifications</div>
                    <div style={styles.notificationList}>
                        {notifications.length === 0 ? (
                            <div style={styles.emptyState}>No notifications</div>
                        ) : (
                            notifications.map(notification => (
                                <div
                                    key={notification.id}
                                    style={{
                                        ...styles.notificationItem,
                                        background: notification.read ? 'white' : '#f0fdf4'
                                    }}
                                    onClick={() => handleNotificationClick(notification)}
                                    onMouseEnter={(e) => e.target.style.background = '#f1f5f9'}
                                    onMouseLeave={(e) => e.target.style.background = notification.read ? 'white' : '#f0fdf4'}
                                >
                                    <div style={styles.notificationMessage}>
                                        <span style={{ color: getTypeColor(notification.type) }}>
                                            {notification.type === 'emergency' ? '🚨 ' : '📋 '}
                                        </span>
                                        {notification.message}
                                    </div>
                                    <div style={styles.notificationTime}>{notification.time}</div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;