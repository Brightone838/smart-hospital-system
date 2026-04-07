import { useNotification as useNotificationContext } from '../context/NotificationContext';

// Re-export useNotification from context for convenience
export const useNotification = () => {
    return useNotificationContext();
};