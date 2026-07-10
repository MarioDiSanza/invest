import { createContext, useContext, useMemo, useState, type PropsWithChildren } from "react";
import { createApiClient } from "../api/client";

type AuthContextValue = {
  token: string | null;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  signOut(): void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      async signIn(email, password) {
        const response = await createApiClient().post<{ accessToken: string }>("/auth/login", { email, password });
        setToken(response.accessToken);
      },
      async signUp(email, password) {
        const response = await createApiClient().post<{ accessToken: string }>("/auth/signup", { email, password });
        setToken(response.accessToken);
      },
      signOut() {
        setToken(null);
      }
    }),
    [token]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function useApi() {
  const { token } = useAuth();
  return useMemo(() => createApiClient(token), [token]);
}
