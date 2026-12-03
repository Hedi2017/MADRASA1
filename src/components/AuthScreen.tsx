import React, { useState } from 'react';
import { AppUser, supabase, supabaseUrl, supabaseAnonKey, getAuthRedirectUrl } from '../supabase';
import { Language, Translations } from '../i18n/translations';

interface AuthScreenProps {
  t: Translations;
  currentLang: Language;
  onLanguageChange: (lang: Language) => void;
  unverifiedUser: AppUser | null;
  onVerifiedRefresh: () => void;
}

type AuthMode = 'signin' | 'signup' | 'reset';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  t,
  currentLang,
  onLanguageChange,
  unverifiedUser,
  onVerifiedRefresh,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showProviderHint, setShowProviderHint] = useState(false);
  const [iframeOAuthUrl, setIframeOAuthUrl] = useState<string | null>(null);

  const activeUnverifiedEmail = unverifiedUser?.email || pendingVerifyEmail;

  const mapAuthError = (err: unknown): string => {
    const rawMsg =
      err && typeof err === 'object' && 'message' in err
        ? String((err as { message: unknown }).message)
        : String(err || t.authGenericError);
    const lower = rawMsg.toLowerCase();

    if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
      setShowProviderHint(true);
      return currentLang === 'fr'
        ? "Le fournisseur Google n'est pas encore activé dans Supabase Authentication."
        : currentLang === 'it'
        ? 'Il provider Google non è ancora abilitato in Supabase Authentication.'
        : currentLang === 'ar'
        ? 'تسجيل الدخول عبر Google غير مفعل بعد في إعدادات Supabase Authentication.'
        : 'Google provider is not enabled in Supabase Authentication yet.';
    }
    if (lower.includes('invalid login credentials')) {
      return currentLang === 'fr'
        ? 'E-mail ou mot de passe incorrect.'
        : currentLang === 'it'
        ? 'E-mail o password non validi.'
        : currentLang === 'ar'
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
        : 'Invalid email or password.';
    }
    if (lower.includes('email not confirmed')) {
      return currentLang === 'fr'
        ? "Votre e-mail n'est pas encore confirmé. Vérifiez votre boîte de réception."
        : currentLang === 'it'
        ? "La tua e-mail non è ancora confermata. Controlla la tua casella di posta."
        : currentLang === 'ar'
        ? 'لم يتم تأكيد بريدك الإلكتروني بعد. يرجى فحص صندوق الوارد.'
        : 'Your email is not confirmed yet. Please check your inbox.';
    }
    if (lower.includes('already registered') || lower.includes('already exists')) {
      return currentLang === 'fr'
        ? 'Un compte existe déjà avec cet e-mail.'
        : currentLang === 'it'
        ? 'Esiste già un account con questa e-mail.'
        : currentLang === 'ar'
        ? 'يوجد حساب مسجل بهذا البريد بالفعل.'
        : 'An account already exists with this email.';
    }
    if (lower.includes('at least 6 characters') || lower.includes('password should be')) {
      return currentLang === 'fr'
        ? 'Le mot de passe doit contenir au moins 6 caractères.'
        : currentLang === 'it'
        ? 'La password deve contenere almeno 6 caratteri.'
        : currentLang === 'ar'
        ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
        : 'Password must be at least 6 characters.';
    }
    return rawMsg || t.authGenericError;
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowProviderHint(false);
    setIframeOAuthUrl(null);
    setIsLoading(true);
    try {
      // Check Supabase Auth settings first so we don't redirect into a raw JSON 400 page
      try {
        const settingsRes = await fetch(`${supabaseUrl}/auth/v1/settings`, {
          headers: { apikey: supabaseAnonKey },
        });
        if (settingsRes.ok) {
          const settings = (await settingsRes.json()) as {
            external?: Record<string, boolean>;
          };
          if (settings.external && settings.external.google === false) {
            setShowProviderHint(true);
            setErrorMsg(
              currentLang === 'fr'
                ? "La connexion Google n'est pas encore activée dans votre projet Supabase. Activez le provider Google ou connectez-vous avec votre e-mail ci-dessous."
                : currentLang === 'it'
                ? 'Il login con Google non è ancora abilitato nel progetto Supabase. Attiva il provider Google o accedi con la tua e-mail qui sotto.'
                : currentLang === 'ar'
                ? 'تسجيل الدخول عبر Google غير مفعل بعد في مشروع Supabase. قم بتفعيله أو سجّل الدخول بالبريد الإلكتروني أدناه.'
                : 'Google sign-in is not enabled in your Supabase project yet. Enable the Google provider or sign in with email below.'
            );
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Proceed to signInWithOAuth if preflight check fails due to network/CORS
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl(),
          skipBrowserRedirect: true,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) throw error;
      if (!data?.url) {
        throw new Error('Missing OAuth redirect URL');
      }

      const inIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (inIframe) {
        // Google blocks framing accounts.google.com inside iframes; offer direct new-tab link
        setIframeOAuthUrl(data.url);
        setIsLoading(false);
        return;
      }

      window.location.assign(data.url);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowProviderHint(false);

    if (mode === 'reset') {
      if (!email.trim()) return;
      setIsLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: getAuthRedirectUrl(),
        });
        if (error) throw error;
        setSuccessMsg(t.authResetSent);
      } catch (err) {
        setErrorMsg(mapAuthError(err));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setErrorMsg(
          currentLang === 'fr'
            ? 'Les mots de passe ne correspondent pas.'
            : currentLang === 'it'
            ? 'Le password non coincidono.'
            : currentLang === 'ar'
            ? 'كلمتا المرور غير متطابقتين.'
            : 'Passwords do not match.'
        );
        return;
      }
      setIsLoading(true);
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: getAuthRedirectUrl(),
            data: {
              full_name: fullName.trim() || undefined,
              pending_school_name: schoolName.trim() || undefined,
            },
          },
        });
        if (error) throw error;

        if (data.user && schoolName.trim()) {
          localStorage.setItem(`pending_school_${data.user.id}`, schoolName.trim());
        }

        // If Supabase requires email confirmation, session is null until verified
        if (!data.session) {
          setPendingVerifyEmail(email.trim());
          setSuccessMsg(t.authVerifySent);
        }
      } catch (err) {
        setErrorMsg(mapAuthError(err));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // mode === 'signin'
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!activeUnverifiedEmail) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: activeUnverifiedEmail,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      if (error) throw error;
      setSuccessMsg(t.authVerifySent);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error && !pendingVerifyEmail) throw error;
      if (data?.user && (data.user.email_confirmed_at || data.user.confirmed_at)) {
        setPendingVerifyEmail(null);
        onVerifiedRefresh();
      } else if (pendingVerifyEmail && password) {
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: pendingVerifyEmail,
          password,
        });
        if (!signInErr && signInData.session) {
          setPendingVerifyEmail(null);
          onVerifiedRefresh();
          return;
        }
        setErrorMsg(
          currentLang === 'fr'
            ? "L'e-mail n'est pas encore vérifié. Cliquez sur le lien reçu dans votre boîte mail."
            : currentLang === 'it'
            ? "L'e-mail non è ancora verificata. Clicca sul link ricevuto nella tua casella."
            : currentLang === 'ar'
            ? 'لم يتم تأكيد البريد بعد. يرجى الضغط على الرابط المرسل إلى بريدك.'
            : 'Email is not verified yet. Please click the confirmation link in your inbox.'
        );
      } else {
        setErrorMsg(
          currentLang === 'fr'
            ? "L'e-mail n'est pas encore vérifié. Cliquez sur le lien reçu dans votre boîte mail."
            : currentLang === 'it'
            ? "L'e-mail non è ancora verificata. Clicca sul link ricevuto nella tua casella."
            : currentLang === 'ar'
            ? 'لم يتم تأكيد البريد بعد. يرجى الضغط على الرابط المرسل إلى بريدك.'
            : 'Email is not verified yet. Please click the confirmation link in your inbox.'
        );
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOutUnverified = async () => {
    await supabase.auth.signOut();
    setPendingVerifyEmail(null);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  return (
    <div
      dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-gradient-to-br from-[#f8f9ff] via-[#eef2ff] to-[#e0e7ff] flex flex-col justify-between p-4 md:p-8"
    >
      {/* Top Bar: Language Switcher */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#00288e] text-white flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-xl">domain</span>
          </div>
          <div>
            <span className="text-xs font-extrabold tracking-wider uppercase text-[#00288e] block leading-none">
              {t.authPortalLabel}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">{t.authTagline}</span>
          </div>
        </div>

        <div className="flex items-center bg-white/90 p-1 rounded-xl border border-slate-200 shadow-2xs">
          {(['it', 'fr', 'en', 'ar'] as Language[]).map((lang) => (
            <button
              key={lang}
              onClick={() => onLanguageChange(lang)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                currentLang === lang
                  ? 'bg-[#00288e] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'it' ? '🇮🇹 IT' : lang === 'ar' ? '🇸🇦 AR' : lang === 'fr' ? '🇫🇷 FR' : '🇬🇧 EN'}
            </button>
          ))}
        </div>
      </div>

      {/* Main Auth Card */}
      <div className="max-w-md w-full mx-auto my-8 bg-white rounded-3xl shadow-xl border border-slate-200/90 p-6 md:p-8 space-y-6">
        {activeUnverifiedEmail ? (
          <div className="space-y-5 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
              <span className="material-symbols-outlined text-3xl">mark_email_unread</span>
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-extrabold text-slate-900">{t.authVerifyTitle}</h1>
              <p className="text-xs text-slate-500 leading-relaxed">{t.authVerifySub}</p>
              <p className="text-xs font-bold text-[#00288e] pt-1">{activeUnverifiedEmail}</p>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium text-left rtl:text-right">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium text-left rtl:text-right">
                {successMsg}
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <button
                onClick={handleCheckVerification}
                disabled={isLoading}
                className="w-full py-3 bg-[#00288e] hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-60"
              >
                {t.authCheckVerifiedBtn}
              </button>
              <button
                onClick={handleResendVerification}
                disabled={isLoading}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all disabled:opacity-60"
              >
                {t.authResendVerify}
              </button>
              <button
                onClick={handleSignOutUnverified}
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors"
              >
                {t.authSwitchAccount}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-extrabold text-[#0b1c30] tracking-tight">
                {mode === 'signin'
                  ? t.authSignInTitle
                  : mode === 'signup'
                  ? t.authSignUpTitle
                  : t.authResetTitle}
              </h1>
              <p className="text-xs text-slate-500 leading-relaxed">
                {mode === 'signin'
                  ? t.authSignInSub
                  : mode === 'signup'
                  ? t.authSignUpSub
                  : t.authResetSub}
              </p>
            </div>

            {/* Mode Switcher Tabs (Sign In / Sign Up) */}
            {mode !== 'reset' && (
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    mode === 'signin'
                      ? 'bg-white text-[#00288e] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.authSignInBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition-all ${
                    mode === 'signup'
                      ? 'bg-white text-[#00288e] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.authSignUpBtn}
                </button>
              </div>
            )}

            {/* Google Sign-In Button */}
            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl flex items-center justify-center gap-3 text-xs font-bold text-slate-800 shadow-2xs transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{t.authContinueWithGoogle}</span>
                </button>

                {iframeOAuthUrl && (
                  <a
                    href={iframeOAuthUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-[#00288e] transition-colors"
                  >
                    <span className="material-symbols-outlined text-base">open_in_new</span>
                    <span>
                      {currentLang === 'fr'
                        ? 'Ouvrir Google dans un nouvel onglet'
                        : currentLang === 'it'
                        ? 'Apri Google in una nuova scheda'
                        : currentLang === 'ar'
                        ? 'افتح تسجيل دخول Google في علامة تبويب جديدة'
                        : 'Open Google Sign-In in New Tab'}
                    </span>
                  </a>
                )}

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="shrink mx-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    {t.authOrWithEmail}
                  </span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>
              </>
            )}

            {/* Alerts */}
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium space-y-1.5">
                <p>{errorMsg}</p>
                {showProviderHint && (
                  <p className="text-[11px] text-red-600/90 leading-relaxed">
                    <a
                      href="https://supabase.com/dashboard/project/roeivodmkndmtadabuno/auth/providers"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-bold hover:text-red-800"
                    >
                      Supabase Dashboard → Authentication → Providers → Google
                    </a>{' '}
                    • Site URL:{' '}
                    <span className="font-mono font-bold">https://madrasa-manager.netlify.app</span>
                  </p>
                )}
              </div>
            )}
            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium">
                {successMsg}
              </div>
            )}

            {/* Email Form */}
            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t.authSchoolNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="Ex: Institut Al-Noor / Scuola Al-Fajr"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t.authFullNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Ahmed Benali"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t.authEmailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="direction@myschool.org"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">
                      {t.authPasswordLabel}
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('reset');
                          setErrorMsg(null);
                          setSuccessMsg(null);
                        }}
                        className="text-[11px] font-semibold text-[#00288e] hover:underline"
                      >
                        {t.authForgotPassword}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rtl:right-auto rtl:left-3 text-slate-400 hover:text-slate-700"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t.authConfirmPasswordLabel}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00288e]/20 focus:border-[#00288e]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#00288e] hover:bg-[#1e40af] text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isLoading && (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                <span>
                  {mode === 'signin'
                    ? t.authSignInBtn
                    : mode === 'signup'
                    ? t.authSignUpBtn
                    : t.authSendResetBtn}
                </span>
              </button>
            </form>

            {mode === 'reset' && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-bold text-[#00288e] hover:underline"
                >
                  {t.authBackToSignIn}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer note */}
      <div className="text-center text-[11px] text-slate-400 font-medium">
        © {new Date().getFullYear()} • {t.authTagline}
      </div>
    </div>
  );
};
