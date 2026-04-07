import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';

const SocketContext = createContext();

export const useSocket = () => {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
};

export const SocketProvider = ({ children, token }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [socket, setSocket] = useState(null);
    const [lastMessage, setLastMessage] = useState(null);
    const reconnectAttempts = useRef(0);
    const maxReconnectAttempts = 5;

    const connect = useCallback(() => {
        if (!token) return;
        
        const wsUrl = `ws://localhost:8080/queue/ws?token=${token}`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('WebSocket connected');
            setIsConnected(true);
            reconnectAttempts.current = 0;
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                setLastMessage(data);
                console.log('WebSocket message:', data);
            } catch (error) {
                console.error('WebSocket message error:', error);
            }
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
            console.log('WebSocket disconnected');
            setIsConnected(false);
            
            if (reconnectAttempts.current < maxReconnectAttempts) {
                setTimeout(() => {
                    reconnectAttempts.current++;
                    connect();
                }, 3000 * reconnectAttempts.current);
            }
        };

        setSocket(ws);
        
        return () => {
            ws.close();
        };
    }, [token]);

    const disconnect = useCallback(() => {
        if (socket) {
            socket.close();
            setSocket(null);
        }
    }, [socket]);

    const sendMessage = useCallback((message) => {
        if (socket && isConnected) {
            socket.send(JSON.stringify(message));
        }
    }, [socket, isConnected]);

    useEffect(() => {
        let cleanup;
        if (token) {
            cleanup = connect();
        }
        return () => {
            if (cleanup) cleanup();
            disconnect();
        };
    }, [token, connect, disconnect]);

    const value = {
        isConnected,
        socket,
        lastMessage,
        sendMessage,
        disconnect
    };

    return (
        <SocketContext.Provider value={value}>
            {children}
        </SocketContext.Provider>
    );
};