import { createContext } from 'react';
import type { AuthSession } from './auth-session';
export const AuthContext = createContext<AuthSession | null>(null);
