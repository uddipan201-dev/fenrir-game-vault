import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, AlertCircle, UserCheck } from "lucide-react";
import { Link, Navigate, useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./AuthPages.module.css";

const validateIdentifier = (value) => {
  if (!String(value || "").trim()) {
    return "Please enter your email or username.";
  }
  return "";
};

const validatePassword = (value) => {
  if (!String(value || "")) {
    return "Please enter your password.";
  }
  return "";
};

const getRedirectPath = (from) => {
  if (!from) return "/";

  const rawPath =
    typeof from === "string"
      ? from
      : `${from.pathname || "/"}${from.search || ""}${from.hash || ""}`;

  const basePath = rawPath.split(/[?#]/)[0];

  if (
    !rawPath.startsWith("/") ||
    rawPath.startsWith("//") ||
    basePath === "/login" ||
    basePath === "/signup"
  ) {
    return "/";
  }

  return rawPath;
};

const LoginPage = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({
    identifier: "",
    password: "",
  });
  const [touched, setTouched] = useState({
    identifier: false,
    password: false,
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath = getRedirectPath(location.state?.from);

  if (user) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleIdentifierChange = (e) => {
    const nextValue = e.target.value;
    setIdentifier(nextValue);

    if (formError) setFormError("");

    if (touched.identifier || fieldErrors.identifier) {
      setFieldErrors((prev) => ({
        ...prev,
        identifier: validateIdentifier(nextValue),
      }));
    }
  };

  const handleIdentifierBlur = () => {
    setTouched((prev) => ({ ...prev, identifier: true }));
    setFieldErrors((prev) => ({
      ...prev,
      identifier: validateIdentifier(identifier),
    }));
  };

  const handlePasswordChange = (e) => {
    const nextValue = e.target.value;
    setPassword(nextValue);

    if (formError) setFormError("");

    if (touched.password || fieldErrors.password) {
      setFieldErrors((prev) => ({
        ...prev,
        password: validatePassword(nextValue),
      }));
    }
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setFieldErrors((prev) => ({
      ...prev,
      password: validatePassword(password),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const identifierError = validateIdentifier(identifier);
    const passwordError = validatePassword(password);

    setTouched({ identifier: true, password: true });
    setFieldErrors({
      identifier: identifierError,
      password: passwordError,
    });

    if (identifierError || passwordError) {
      setFormError("");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const result = await login(identifier, password);
      if (!result?.ok) {
        setFormError(result?.error || "Invalid email/username or password.");
        return;
      }
      navigate(redirectPath, { replace: true });
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (isSubmitting) return;

    setFormError("");
    setIsSubmitting(true);

    try {
      const result = await demoLogin();
      if (!result?.ok) {
        setFormError(result?.error || "Unable to start demo session.");
        return;
      }
      navigate(redirectPath, { replace: true });
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <Link to="/" className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to Fenrir</span>
      </Link>

      <div className={styles.container}>
        <header className={styles.brandHeader}>
          <Link to="/" className={styles.brandLink}>
            <span className={styles.brandTitle}>FENRIR</span>
            <span className={styles.brandSubtitle}>GAME VAULT</span>
          </Link>
        </header>

        <section className={styles.card} aria-labelledby="login-heading">
          <div className={styles.cardHeader}>
            <h1 id="login-heading" className={styles.cardTitle}>
              Welcome Back
            </h1>
            <p className={styles.cardSubtitle}>
              Log in to access your game library and wishlist
            </p>
          </div>

          <button
            type="button"
            className={styles.demoBtn}
            onClick={handleDemoLogin}
            disabled={isSubmitting}
          >
            <span className={styles.demoBtnTitle}>
              <UserCheck size={17} aria-hidden="true" />
              <span>Continue as Demo User</span>
            </span>
            <span className={styles.demoBtnSub}>Instant 1-Click Access</span>
          </button>

          <div className={styles.divider}>
            <span className={styles.dividerText}>Or log in with account</span>
          </div>

          {formError && (
            <div className={styles.formError} role="alert">
              <AlertCircle
                size={16}
                className={styles.formErrorIcon}
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label htmlFor="login-identifier" className={styles.label}>
                Email or Username
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Enter email or username"
                value={identifier}
                onChange={handleIdentifierChange}
                onBlur={handleIdentifierBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={
                  fieldErrors.identifier ? "login-identifier-error" : undefined
                }
                className={`${styles.input} ${
                  fieldErrors.identifier ? styles.inputError : ""
                }`}
              />
              {fieldErrors.identifier && (
                <p
                  id="login-identifier-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.identifier}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="login-password" className={styles.label}>
                Password
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={handlePasswordBlur}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? "login-password-error" : undefined
                  }
                  className={`${styles.input} ${styles.passwordInput} ${
                    fieldErrors.password ? styles.inputError : ""
                  }`}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p
                  id="login-password-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Logging In..." : "Log In to Vault"}
            </button>
          </form>

          <p className={styles.switchText}>
            Don't have an account?{" "}
            <Link
              to="/signup"
              state={location.state}
              className={styles.switchLink}
            >
              Create Account
            </Link>
          </p>

          <p className={styles.disclaimer}>
            Fenrir Game Vault is a portfolio demo. No real games are sold and no
            real payments are processed.
          </p>
        </section>
      </div>
    </main>
  );
};

export default LoginPage;
