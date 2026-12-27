import { createContext, useContext, useState, type PropsWithChildren } from 'react';

export type UserRole = 'admin' | 'employee';

export type AuthSession = {
  role: UserRole;
  subject: string;
  employeeKey?: string;
  accessToken?: string;
};

type SessionContextValue = {
  session: AuthSession | null;
  signIn: (session: AuthSession) => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<AuthSession | null>(null);

  return (
    <SessionContext.Provider
      value={{
        session,
        signIn: setSession,
        signOut: () => setSession(null),
      }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession must be used within a SessionProvider.');
  }
  return value;
}
