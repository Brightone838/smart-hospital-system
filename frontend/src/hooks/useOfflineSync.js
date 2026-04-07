import { useState, useEffect, useCallback } from 'react';

const OFFLINE_QUEUE_KEY = 'offline_actions';

export const useOfflineSync = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [pendingActions, setPendingActions] = useState([]);

    // Load pending actions from localStorage
    useEffect(() => {
        const saved = localStorage.getItem(OFFLINE_QUEUE_KEY);
        if (saved) {
            try {
                setPendingActions(JSON.parse(saved));
            } catch (error) {
                console.error('Error loading offline queue:', error);
            }
        }
    }, []);

    // Save pending actions to localStorage
    const savePendingActions = useCallback((actions) => {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(actions));
        setPendingActions(actions);
    }, []);

    // Add action to offline queue
    const queueAction = useCallback((action) => {
        const newAction = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            ...action,
            retryCount: 0
        };
        savePendingActions([...pendingActions, newAction]);
    }, [pendingActions, savePendingActions]);

    // Process pending actions when online
    const processPendingActions = useCallback(async (processFn) => {
        if (!isOnline || pendingActions.length === 0) return;

        const results = [];
        const failed = [];

        for (const action of pendingActions) {
            try {
                const result = await processFn(action);
                results.push({ ...action, success: true, result });
            } catch (error) {
                console.error('Failed to process action:', action, error);
                failed.push({ ...action, retryCount: action.retryCount + 1 });
            }
        }

        // Keep failed actions for retry, remove successful ones
        const maxRetries = 3;
        const remaining = failed.filter(a => a.retryCount < maxRetries);
        savePendingActions(remaining);

        return { processed: results.length, failed: remaining.length };
    }, [isOnline, pendingActions, savePendingActions]);

    // Monitor online/offline status
    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
        };
        const handleOffline = () => {
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return {
        isOnline,
        pendingActions,
        queueAction,
        processPendingActions,
        pendingCount: pendingActions.length
    };
};