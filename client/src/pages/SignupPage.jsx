import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";
import { Link, Navigate, useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./AuthPages.module.css";

const validateUsername = (value) => {
  const clean = String(value || "").trim();

  if (!clean) {
    return "Please enter a username.";
  }

  if (clean.length < 3 || clean.length > 20) {
    return "Username must be between 3 and 20 characters.";
  }

  if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
    return "Username can only contain letters, numbers, and underscores.";
  }

  return "";
};

const validateEmail = (value) => {
  const clean = String(value || "").trim().toLowerCase();

  if (!clean) {
    return "Please enter your email address.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return "Please enter a valid email address.";
  }

  return "";
};

const validatePassword = (value) => {
  const raw = String(value || "");

  if (!raw) {
    return "Please enter a password.";
  }

  if (raw !== raw.trim()) {
    return "Password cannot start or end with spaces.";
  }

  if (raw.length < 8) {
    return "Password must be at least 8 characters.";
  }

  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    return "Password must include at least one letter and one number.";
  }

  return "";
};

const validateConfirmPassword = (value, passwordValue) => {
  const raw = String(value || "");

  if (!raw) {
    return "Please confirm your password.";
  }

  if (raw !== String(passwordValue || "")) {
    return "Passwords do not match.";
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

const SignupPage = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [touched, setTouched] = useState({
    username: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath = getRedirectPath(location.state?.from);

  if (user) {
    return <Navigate to={redirectPath} replace />;
  }

  const handleUsernameChange = (e) => {
    const nextValue = e.target.value;
    setUsername(nextValue);

    if (formError) setFormError("");

    if (touched.username || fieldErrors.username) {
      setFieldErrors((prev) => ({
        ...prev,
        username: validateUsername(nextValue),
      }));
    }
  };

  const handleUsernameBlur = () => {
    setTouched((prev) => ({ ...prev, username: true }));
    setFieldErrors((prev) => ({
      ...prev,
      username: validateUsername(username),
    }));
  };

  const handleEmailChange = (e) => {
    const nextValue = e.target.value;
    setEmail(nextValue);

    if (formError) setFormError("");

    if (touched.email || fieldErrors.email) {
      setFieldErrors((prev) => ({
        ...prev,
        email: validateEmail(nextValue),
      }));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setFieldErrors((prev) => ({
      ...prev,
      email: validateEmail(email),
    }));
  };

  const handlePasswordChange = (e) => {
    const nextValue = e.target.value;
    setPassword(nextValue);

    if (formError) setFormError("");

    if (
      touched.password ||
      fieldErrors.password ||
      touched.confirmPassword ||
      fieldErrors.confirmPassword
    ) {
      setFieldErrors((prev) => ({
        ...prev,
        password:
          touched.password || prev.password
            ? validatePassword(nextValue)
            : prev.password,
        confirmPassword:
          touched.confirmPassword || prev.confirmPassword
            ? validateConfirmPassword(confirmPassword, nextValue)
            : prev.confirmPassword,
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

  const handleConfirmPasswordChange = (e) => {
    const nextValue = e.target.value;
    setConfirmPassword(nextValue);

    if (formError) setFormError("");

    if (touched.confirmPassword || fieldErrors.confirmPassword) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmPassword: validateConfirmPassword(nextValue, password),
      }));
    }
  };

  const handleConfirmPasswordBlur = () => {
    setTouched((prev) => ({ ...prev, confirmPassword: true }));
    setFieldErrors((prev) => ({
      ...prev,
      confirmPassword: validateConfirmPassword(confirmPassword, password),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const usernameError = validateUsername(username);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    const confirmPasswordError = validateConfirmPassword(
      confirmPassword,
      password,
    );

    setTouched({
      username: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setFieldErrors({
      username: usernameError,
      email: emailError,
      password: passwordError,
      confirmPassword: confirmPasswordError,
    });

    if (usernameError || emailError || passwordError || confirmPasswordError) {
      setFormError("");
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const result = await register(username, email, password);
      if (!result?.ok) {
        setFormError(
          result?.error || "Unable to create account. Please try again.",
        );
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

        <section className={styles.card} aria-labelledby="signup-heading">
          <div className={styles.cardHeader}>
            <h1 id="signup-heading" className={styles.cardTitle}>
              Create Your Account
            </h1>
            <p className={styles.cardSubtitle}>
              Join Fenrir Game Vault to discover and collect games
            </p>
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
              <label htmlFor="signup-username" className={styles.label}>
                Username
              </label>
              <input
                id="signup-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Enter username"
                value={username}
                onChange={handleUsernameChange}
                onBlur={handleUsernameBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.username)}
                aria-describedby={
                  fieldErrors.username
                    ? "signup-username-error"
                    : "signup-username-hint"
                }
                className={`${styles.input} ${
                  fieldErrors.username ? styles.inputError : ""
                }`}
              />
              {fieldErrors.username ? (
                <p
                  id="signup-username-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.username}
                </p>
              ) : (
                <p id="signup-username-hint" className={styles.hintText}>
                  3-20 characters. Letters, numbers, and underscores only.
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="signup-email" className={styles.label}>
                Email Address
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter email address"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? "signup-email-error" : undefined
                }
                className={`${styles.input} ${
                  fieldErrors.email ? styles.inputError : ""
                }`}
              />
              {fieldErrors.email && (
                <p
                  id="signup-email-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="signup-password" className={styles.label}>
                Password
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={handlePasswordBlur}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password
                      ? "signup-password-error"
                      : "signup-password-hint"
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
              {fieldErrors.password ? (
                <p
                  id="signup-password-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.password}
                </p>
              ) : (
                <p id="signup-password-hint" className={styles.hintText}>
                  At least 8 characters, including 1 letter and 1 number.
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="signup-confirm-password" className={styles.label}>
                Confirm Password
              </label>
              <div className={styles.inputWrap}>
                <input
                  id="signup-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm password"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  onBlur={handleConfirmPasswordBlur}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? "signup-confirm-password-error"
                      : undefined
                  }
                  className={`${styles.input} ${styles.passwordInput} ${
                    fieldErrors.confirmPassword ? styles.inputError : ""
                  }`}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  disabled={isSubmitting}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p
                  id="signup-confirm-password-error"
                  className={styles.errorText}
                  role="alert"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className={styles.switchText}>
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state}
              className={styles.switchLink}
            >
              Log In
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

export default SignupPage;
