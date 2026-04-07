import { useAuth as useAuthContext } from '../context/AuthContext';

// Re-export useAuth from context for convenience
export const useAuth = () => {
    return useAuthContext();
};