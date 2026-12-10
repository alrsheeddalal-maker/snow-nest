import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useGetSupabaseAuthConfig } from "@workspace/api-client-react";
import { createClient, type User } from "@supabase/supabase-js";
import { LoaderCircle, LogOut, X } from "lucide-react";

type AuthMode = "sign-in" | "sign-up";

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "That email and password do not match.";
  if (normalized.includes("user already registered")) return "That email already has an account. Sign in instead.";
  if (normalized.includes("password")) return "Choose a password that meets your Supabase Auth requirements.";
  if (normalized.includes("redirect")) return "Add this Snow Nest URL to Supabase Auth’s allowed redirect URLs.";
  return message || "We couldn’t complete that request. Please try again.";
}

export default function AuthControl() {
  const configQuery = useGetSupabaseAuthConfig({ query: { staleTime: Infinity, retry: 1 } });
  const client = useMemo(() => {
    const config = configQuery.data;
    return config ? createClient(config.url, config.anonKey) : null;
  }, [configQuery.data?.url, configQuery.data?.anonKey]);

  const [user, setUser] = useState<User | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    if (!client) {
      setUser(null);
      setSessionReady(!configQuery.isLoading);
      return;
    }

    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setSessionReady(true);
      setSignOutError("");
    });

    void client.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setSessionReady(true);
    }).catch(() => {
      if (active) setSessionReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client, configQuery.isLoading]);

  useEffect(() => {
    if (!dialogOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialogOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialogOpen]);

  function openDialog() {
    setMode("sign-in");
    setFormError("");
    setNotice("");
    setDialogOpen(true);
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setNotice("");

    if (!client) {
      setFormError("Supabase Auth configuration is unavailable. Check the server settings.");
      return;
    }
    if (mode === "sign-up" && password.length < 8) {
      setFormError("Use a password with at least 8 characters.");
      return;
    }
    if (mode === "sign-up" && password !== confirmPassword) {
      setFormError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "sign-up") {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
          },
        });
        if (error) {
          setFormError(friendlyAuthError(error.message));
        } else if (!data.session) {
          setNotice("Account created. Check your email to confirm it before signing in.");
        } else {
          setDialogOpen(false);
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setFormError(friendlyAuthError(error.message));
        } else {
          setDialogOpen(false);
        }
      }
    } catch {
      setFormError("We couldn’t reach Supabase Auth. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!client) return;
    setSignOutError("");
    try {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) setSignOutError("Could not sign out. Please try again.");
    } catch {
      setSignOutError("Could not sign out. Please try again.");
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setFormError("");
    setNotice("");
  }

  return <>
    <div className="auth-header">
      {sessionReady && user
        ? <>
            <span className="auth-user-email" title={user.email ?? "Signed in"}>{user.email}</span>
            <button className="auth-header-button" type="button" onClick={() => void signOut()} aria-label="Sign out of Snow Nest" data-testid="button-auth-sign-out">
              <LogOut size={14} /> Sign out
            </button>
          </>
        : <button className="auth-header-button" type="button" onClick={openDialog} disabled={configQuery.isLoading} data-testid="button-auth-open">
            {configQuery.isLoading ? <><LoaderCircle size={14} className="auth-spinner" /> Loading</> : "Sign in"}
          </button>}
      {signOutError && <span className="auth-inline-error" role="status">{signOutError}</span>}
    </div>

    {dialogOpen && <div className="auth-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) setDialogOpen(false);
    }}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title" aria-describedby="auth-dialog-description">
        <button className="auth-close" type="button" onClick={() => setDialogOpen(false)} aria-label="Close sign-in dialog" data-testid="button-auth-close"><X size={18} /></button>
        <div className="auth-eyebrow">Snow Nest account</div>
        <h2 id="auth-dialog-title">{mode === "sign-in" ? "Welcome back." : "Join Snow Nest."}</h2>
        <p id="auth-dialog-description">{mode === "sign-in" ? "Sign in to your account with your email and password." : "Create an account with your email and a password."}</p>

        {configQuery.isError && <p className="auth-form-error" role="alert">Supabase Auth configuration is unavailable. Check the server settings.</p>}
        {formError && <p className="auth-form-error" role="alert" data-testid="status-auth-error">{formError}</p>}
        {notice && <p className="auth-form-notice" role="status" data-testid="status-auth-notice">{notice}</p>}

        <form className="auth-form" onSubmit={submitAuth}>
          <label htmlFor="auth-email">Email</label>
          <input id="auth-email" type="email" name="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} data-testid="input-auth-email" />
          <label htmlFor="auth-password">Password</label>
          <input id="auth-password" type="password" name="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required minLength={mode === "sign-up" ? 8 : 1} value={password} onChange={(event) => setPassword(event.target.value)} data-testid="input-auth-password" />
          {mode === "sign-up" && <>
            <label htmlFor="auth-confirm-password">Confirm password</label>
            <input id="auth-confirm-password" type="password" name="confirm-password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} data-testid="input-auth-confirm-password" />
          </>}
          <button className="auth-submit" type="submit" disabled={busy || !client} data-testid="button-auth-submit">
            {busy ? <><LoaderCircle size={16} className="auth-spinner" /> {mode === "sign-in" ? "Signing in…" : "Creating account…"}</> : mode === "sign-in" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="auth-mode-switch">
          {mode === "sign-in" ? "New to Snow Nest?" : "Already have an account?"}
          {" "}
          <button type="button" onClick={() => changeMode(mode === "sign-in" ? "sign-up" : "sign-in")} data-testid="button-auth-switch-mode">
            {mode === "sign-in" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </section>
    </div>}
  </>;
}
