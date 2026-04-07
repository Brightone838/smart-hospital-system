import { useSocket } from '../context/SocketContext';

export const useWebSocket = () => {
    const { isConnected, lastMessage, sendMessage } = useSocket();
    
    return {
        isConnected,
        lastMessage,
        sendMessage
    };
};