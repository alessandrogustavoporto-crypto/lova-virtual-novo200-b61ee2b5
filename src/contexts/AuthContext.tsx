import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import type { Tables } from "@/integrations/supabase/types";

interface SignUpData {
  name: string;
  cpfCnpj: string;
  cro: string;
  phone?: string;
  addressStreet?: string;
  addressComplement?: string;
  addressNeighborhood?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  customer: Tables<"customers"> | null;
  loading: boolean;
  signUp: (email: string, password: string, data: SignUpData) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [customer, setCustomer] = useState<Tables<"customers"> | null>(null);
  const [loading, setLoading] = useState(true);
  // Flag para evitar que o listener faça signOut automático durante a janela
  // de criação do customer (race condition pós-signup).
  const justSignedUpRef = useRef(false);

  const fetchCustomer = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.error("[fetchCustomer] error:", error);
    }
    setCustomer(data ?? null);
    return data ?? null;
  }, []);

  // Tenta buscar o customer com retries — útil em race conditions logo após
  // signup, onde o INSERT pode ainda não estar visível para o SELECT.
  const fetchCustomerWithRetry = useCallback(async (userId: string, attempts = 3, delayMs = 350) => {
    for (let i = 0; i < attempts; i++) {
      const c = await fetchCustomer(userId);
      if (c) return c;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, delayMs));
    }
    return null;
  }, [fetchCustomer]);

  useEffect(() => {
    let mounted = true;

    const resolve = async (session: Session | null) => {
      if (!mounted) return;
      if (session?.user) {
        const { data: adminRole } = await (supabase as any)
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (adminRole) {
          if (mounted) {
            setUser(null);
            setSession(null);
            setCustomer(null);
          }
        } else {
          setSession(session);
          setUser(session.user);
          // Retry para evitar tela branca quando o customer acabou de ser criado.
          const c = await fetchCustomerWithRetry(session.user.id, justSignedUpRef.current ? 5 : 3, 400);
          if (!c && mounted) {
            // NÃO derrubar a sessão: pode ser um atraso transiente do RLS/replicação
            // após refresh da página. Mantemos o usuário logado; o customer será
            // carregado em uma próxima tentativa/listener.
            console.warn("[Auth] Customer não retornado agora. Mantendo sessão ativa.");
          } else if (c?.blocked && mounted) {
            await supabase.auth.signOut();
            setUser(null);
            setSession(null);
            setCustomer(null);
          }
        }
      } else {
        setSession(null);
        setUser(null);
        setCustomer(null);
      }
      if (mounted) setLoading(false);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer to avoid deadlocks within the auth callback
      setTimeout(() => { resolve(session); }, 0);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      resolve(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchCustomerWithRetry]);

  const signUp = useCallback(async (email: string, password: string, data: SignUpData) => {
    justSignedUpRef.current = true;
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });

    if (authError) {
      justSignedUpRef.current = false;
      console.error("[signUp] auth error:", authError);
      const msg = authError.message?.toLowerCase() || "";
      if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
        return { error: "Este e-mail já está cadastrado. Faça login na aba ao lado." };
      }
      if (msg.includes("rate")) {
        return { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
      }
      return { error: authError.message };
    }

    const identities = (authData?.user as any)?.identities;
    if (!authData?.user || (Array.isArray(identities) && identities.length === 0)) {
      justSignedUpRef.current = false;
      return { error: "Este e-mail já existe no sistema. Use a aba 'Login' para entrar, ou peça ao administrador para liberar o e-mail." };
    }

    const userId = authData.user.id;

    const payload = {
      user_id: userId,
      email,
      name: data.name,
      cpf_cnpj: data.cpfCnpj,
      cro: data.cro,
      phone: data.phone || null,
      address_street: data.addressStreet || null,
      address_complement: data.addressComplement || null,
      address_neighborhood: data.addressNeighborhood || null,
      address_city: data.addressCity || null,
      address_state: data.addressState || null,
      address_zip: data.addressZip || null,
    };

    const { error: custError } = await supabase.from("customers").insert(payload);
    if (custError) {
      justSignedUpRef.current = false;
      console.error("[signUp] insert customer failed:", custError);
      return { error: `Erro ao criar perfil: ${custError.message}` };
    }

    // Hidrata imediatamente (com retry) para evitar tela branca em /minha-conta
    setUser(authData.user);
    setSession(authData.session ?? null);
    await fetchCustomerWithRetry(userId, 5, 300);

    // Libera a flag após uma pequena janela para o listener processar.
    setTimeout(() => { justSignedUpRef.current = false; }, 3000);

    return { error: null };
  }, [fetchCustomerWithRetry]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { data: blockedCustomer } = await supabase
      .from("customers")
      .select("blocked")
      .eq("email", email)
      .maybeSingle();
    if (blockedCustomer?.blocked) {
      return { error: "Sua conta está bloqueada. Entre em contato com a Dental Müller." };
    }
    const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      return { error: error.message };
    }
    if (signInData.user) {
      const { data: c } = await supabase
        .from("customers")
        .select("blocked")
        .eq("user_id", signInData.user.id)
        .maybeSingle();
      if (c?.blocked) {
        await supabase.auth.signOut();
        return { error: "Sua conta está bloqueada. Entre em contato com a Dental Müller." };
      }
      setUser(signInData.user);
      setSession(signInData.session);
      await fetchCustomer(signInData.user.id);
    }
    return { error: null };
  }, [fetchCustomer]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setCustomer(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, customer, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
