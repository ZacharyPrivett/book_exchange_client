import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useState } from 'react';
import type { AxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { LegalAcknowledgment } from '../components/LegalAcknowledgment';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/profileService';
import { legalService } from '../services/legalService';
import type { UserProfile } from '../types/profile';
import { bookError, bookField, bookFieldControl, bookForm, bookFormActions, btnPrimary } from '../styles/bookClasses';
import { PRIVACY_VERSION, TERMS_VERSION } from '../utils/legal';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const fieldGrid = 'grid grid-cols-2 gap-4 max-md:grid-cols-1';

interface SetupForm {
  firstName: string;
  lastName: string;
  displayName: string;
  age: string;
}

type SetupErrors = Partial<Record<keyof SetupForm | 'acceptTerms' | 'general', string>>;

// Google and Microsoft sign-ins don't collect these details, so new OAuth accounts finish them here before using the app.
export const FinishSetup = () => {
  const { updateUser, markLegalAccepted } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<SetupForm>({ firstName: '', lastName: '', displayName: '', age: '' });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<SetupErrors>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    profileService
      .getMyProfile()
      .then((data) => {
        if (data.age) {
          // Already set up, so there's nothing left to finish.
          updateUser({ needsAccountSetup: false });
          navigate('/dashboard', { replace: true });
          return;
        }
        setProfile(data);
        setForm({
          firstName: data.firstName ?? '',
          lastName: data.lastName ?? '',
          displayName: data.displayName ?? '',
          age: '',
        });
      })
      .catch(() => setErrors({ general: 'Could not load your account. Please try again later.' }))
      .finally(() => setLoading(false));
  }, [navigate, updateUser]);

  const handleChange = (field: keyof SetupForm) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined, general: undefined }));
  };

  const validate = (): SetupErrors => {
    const next: SetupErrors = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required.';
    if (!form.lastName.trim()) next.lastName = 'Last name is required.';
    if (!form.displayName.trim()) next.displayName = 'Username is required.';
    const age = Number(form.age);
    if (!form.age.trim()) next.age = 'Age is required.';
    else if (!Number.isInteger(age) || age < 18 || age > 120) next.age = 'You must be at least 18 years old.';
    if (!acceptedTerms) next.acceptTerms = 'You must agree to the Terms of Service to continue.';
    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile) return;

    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      await legalService.accept({
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
        source: 'FinishSetup',
      });
      markLegalAccepted();
      const updated = await profileService.updateMyProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        displayName: form.displayName.trim(),
        phoneNumber: profile.phoneNumber,
        avatarUrl: profile.avatarUrl,
        age: form.age.trim(),
      });
      updateUser({ displayName: updated.displayName, needsAccountSetup: false });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const message = (error as AxiosError<{ message?: string }>).response?.data?.message;
      setErrors({ general: message ?? 'Could not save your details. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const renderField = (id: keyof SetupForm, label: string, type = 'text') => (
    <div className={bookField}>
      <label htmlFor={`setup-${id}`}>{label} *</label>
      <input
        id={`setup-${id}`}
        type={type}
        className={bookFieldControl}
        value={form[id]}
        onChange={handleChange(id)}
        disabled={saving}
        aria-invalid={errors[id] ? true : undefined}
      />
      {errors[id] && <span className={bookError}>{errors[id]}</span>}
    </div>
  );

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[700px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Finish setting up your account</h1>
          <p className="text-[#666]">
            Before you start trading, we need a few details. You must be 18 or older to use QC Book Trader.
          </p>
        </section>

        <section className={panel}>
          {loading && <p className="text-[#777]">Loading your account...</p>}
          {!loading && errors.general && !profile && <p className={bookError} role="alert">{errors.general}</p>}

          {!loading && profile && (
            <form className={bookForm} onSubmit={handleSubmit} noValidate>
              <div className={fieldGrid}>
                {renderField('firstName', 'First name')}
                {renderField('lastName', 'Last name')}
              </div>
              {renderField('displayName', 'Username (shown to other users)')}
              {renderField('age', 'Age', 'number')}

              <div className={bookField}>
                <LegalAcknowledgment
                  id="setup-acceptTerms"
                  checked={acceptedTerms}
                  disabled={saving}
                  onChange={(checked) => {
                    setAcceptedTerms(checked);
                    setErrors((current) => ({ ...current, acceptTerms: undefined }));
                  }}
                >
                  I agree to the{' '}
                  <Link to="/terms" target="_blank" rel="noreferrer">Terms of Service</Link> (version {TERMS_VERSION}),
                  including the assumption of risk and limitation of liability, and have read the{' '}
                  <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link> (version {PRIVACY_VERSION}).
                </LegalAcknowledgment>
                {errors.acceptTerms && <span className={bookError}>{errors.acceptTerms}</span>}
              </div>

              {errors.general && <p className={bookError} role="alert">{errors.general}</p>}

              <div className={bookFormActions}>
                <button type="submit" className={btnPrimary} disabled={saving}>
                  {saving ? 'Saving...' : 'Continue'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};

export default FinishSetup;
