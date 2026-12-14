import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { RegisterFormData, FormErrors } from '../types/auth';
import { AuthLayout } from '../components/AuthLayout';
import { LegalAcknowledgment } from '../components/LegalAcknowledgment';
import { PRIVACY_VERSION, TERMS_VERSION } from '../utils/legal';
import {
  authCard,
  authError,
  authField,
  authFieldError,
  authFieldGrid,
  authForm,
  authHint,
  authInput,
  authInputError,
  authLabel,
  authSubmit,
  authSubtitle,
  authSuccess,
  authSwitch,
  authTitle,
} from '../styles/authClasses';

export const Signup = () => {
  const [formData, setFormData] = useState<RegisterFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    displayName: '',
    age: '',
    phoneNumber: '',
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Already logged in? No need to show the signup page.
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 10) {
      newErrors.password = 'Password must be at least 10 characters';
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // First name validation
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    // Last name validation
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    // Display name validation
    if (!formData.displayName.trim()) {
      newErrors.displayName = 'Username is required';
    } else if (formData.displayName.length < 3) {
      newErrors.displayName = 'Username must be at least 3 characters';
    }

    // Age validation
    if (!formData.age) {
      newErrors.age = 'Age is required';
    } else if (parseInt(formData.age) < 18) {
      newErrors.age = 'You must be at least 18 years old';
    }

    if (!acceptedTerms) {
      newErrors.acceptTerms = 'You must agree to the Terms of Service to create an account';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await register({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        displayName: formData.displayName,
        age: formData.age,
        phoneNumber: formData.phoneNumber || undefined,
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
      });

      setSuccessMessage('Account created successfully! Redirecting to dashboard...');

      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed. Please try again.';
      setErrors({ general: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className={authCard}>
        <h1 className={authTitle}>Create your account</h1>
        <p className={authSubtitle}>Start trading books with your community.</p>

        {successMessage && <div className={authSuccess}>{successMessage}</div>}
        {errors.general && <div className={authError}>{errors.general}</div>}

        <form onSubmit={handleSubmit} className={authForm} noValidate>
          <div className={authFieldGrid}>
            <div className={authField}>
              <label htmlFor="firstName" className={authLabel}>First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                disabled={loading}
                className={errors.firstName ? authInputError : authInput}
              />
              {errors.firstName && <span className={authFieldError}>{errors.firstName}</span>}
            </div>

            <div className={authField}>
              <label htmlFor="lastName" className={authLabel}>Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                disabled={loading}
                className={errors.lastName ? authInputError : authInput}
              />
              {errors.lastName && <span className={authFieldError}>{errors.lastName}</span>}
            </div>
          </div>

          <div className={authField}>
            <label htmlFor="displayName" className={authLabel}>Username *</label>
            <input
              type="text"
              id="displayName"
              name="displayName"
              value={formData.displayName}
              onChange={handleChange}
              disabled={loading}
              className={errors.displayName ? authInputError : authInput}
              placeholder="This will be visible to other users"
            />
            {errors.displayName && <span className={authFieldError}>{errors.displayName}</span>}
          </div>

          <div className={authField}>
            <label htmlFor="email" className={authLabel}>Email *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
              className={errors.email ? authInputError : authInput}
              autoComplete="email"
            />
            {errors.email && <span className={authFieldError}>{errors.email}</span>}
          </div>

          <div className={authFieldGrid}>
            <div className={authField}>
              <label htmlFor="age" className={authLabel}>Age *</label>
              <input
                type="number"
                id="age"
                name="age"
                value={formData.age}
                onChange={handleChange}
                disabled={loading}
                className={errors.age ? authInputError : authInput}
                min="13"
              />
              {errors.age && <span className={authFieldError}>{errors.age}</span>}
            </div>

            <div className={authField}>
              <label htmlFor="phoneNumber" className={authLabel}>Phone Number</label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                disabled={loading}
                placeholder="Optional"
                className={authInput}
              />
            </div>
          </div>

          <div className={authField}>
            <label htmlFor="password" className={authLabel}>Password *</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
              className={errors.password ? authInputError : authInput}
              autoComplete="new-password"
            />
            {errors.password && <span className={authFieldError}>{errors.password}</span>}
            <small className={authHint}>Minimum 10 characters</small>
          </div>

          <div className={authField}>
            <label htmlFor="confirmPassword" className={authLabel}>Confirm Password *</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={loading}
              className={errors.confirmPassword ? authInputError : authInput}
              autoComplete="new-password"
            />
            {errors.confirmPassword && <span className={authFieldError}>{errors.confirmPassword}</span>}
          </div>

          <div className={authField}>
            <LegalAcknowledgment
              id="acceptTerms"
              checked={acceptedTerms}
              disabled={loading}
              onChange={(checked) => {
                setAcceptedTerms(checked);
                setErrors((prev) => ({ ...prev, acceptTerms: undefined }));
              }}
            >
              I am 18 or older and agree to the{' '}
              <Link to="/terms" target="_blank" rel="noreferrer">Terms of Service</Link>, including the assumption of
              risk and limitation of liability, and have read the{' '}
              <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link>.
            </LegalAcknowledgment>
            {errors.acceptTerms && <span className={authFieldError}>{errors.acceptTerms}</span>}
          </div>

          <button type="submit" className={authSubmit} disabled={loading}>
            {loading ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <p className={authSwitch}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Signup;
