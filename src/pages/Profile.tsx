import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { AxiosError } from 'axios';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/profileService';
import type { UserProfile } from '../types/profile';
import { bookError, bookField, bookFieldControl, bookForm, bookFormActions, btnPrimary, btnSecondary } from '../styles/bookClasses';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sectionTitle = 'm-0 mb-[0.35rem] text-[1.5rem] text-[#333]';
const successText = 'text-[#4b8f5a]';
const fieldGrid = 'grid grid-cols-2 gap-4 max-md:grid-cols-1';

// Editable profile fields as strings so inputs stay controlled; blanks become null on save.
interface ProfileForm {
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string;
  avatarUrl: string;
  age: string;
}

type RequiredField = 'firstName' | 'lastName' | 'displayName';

const toForm = (profile: UserProfile): ProfileForm => ({
  firstName: profile.firstName,
  lastName: profile.lastName,
  displayName: profile.displayName,
  phoneNumber: profile.phoneNumber ?? '',
  avatarUrl: profile.avatarUrl ?? '',
  age: profile.age ?? '',
});

export const Profile = () => {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RequiredField, string>>>({});

  useEffect(() => {
    profileService
      .getMyProfile()
      .then((data) => {
        setProfile(data);
        setForm(toForm(data));
      })
      .catch(() => setLoadError('Could not load your profile. Please try again later.'))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field: keyof ProfileForm) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => (current ? { ...current, [field]: event.target.value } : current));
    setSaveSuccess('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;

    const errors: Partial<Record<RequiredField, string>> = {};
    if (!form.firstName.trim()) errors.firstName = 'First name is required.';
    if (!form.lastName.trim()) errors.lastName = 'Last name is required.';
    if (!form.displayName.trim()) errors.displayName = 'Username is required.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      const updated = await profileService.updateMyProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        displayName: form.displayName.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        avatarUrl: form.avatarUrl.trim() || null,
        age: form.age.trim() || null,
      });
      setProfile(updated);
      setForm(toForm(updated));
      updateUser({ displayName: updated.displayName });
      setSaveSuccess('Profile saved.');
    } catch (error) {
      const message = (error as AxiosError<{ message?: string }>).response?.data?.message;
      setSaveError(message ?? 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    id: keyof ProfileForm,
    label: string,
    options: { type?: string; required?: boolean; placeholder?: string } = {},
  ) => {
    const error = id in fieldErrors ? fieldErrors[id as RequiredField] : undefined;
    return (
      <div className={bookField}>
        <label htmlFor={`profile-${id}`}>
          {label}
          {options.required && ' *'}
        </label>
        <input
          id={`profile-${id}`}
          type={options.type ?? 'text'}
          className={bookFieldControl}
          value={form?.[id] ?? ''}
          onChange={handleChange(id)}
          placeholder={options.placeholder}
          aria-invalid={error ? true : undefined}
        />
        {error && <span className={bookError}>{error}</span>}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[800px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Your Profile</h1>
          <p className="text-[#666]">Update how you appear to other book traders.</p>
        </section>

        <section className={panel}>
          {loading && <p className="text-[#777]">Loading your profile...</p>}
          {!loading && loadError && <p className={bookError}>{loadError}</p>}

          {!loading && !loadError && profile && form && (
            <form className={bookForm} onSubmit={handleSubmit} noValidate>
              <h2 className={sectionTitle}>Basic information</h2>

              <div className={fieldGrid}>
                {renderField('firstName', 'First name', { required: true })}
                {renderField('lastName', 'Last name', { required: true })}
              </div>
              {renderField('displayName', 'Username (shown to other users)', { required: true })}

              <div className={bookField}>
                <label htmlFor="profile-email">Email</label>
                <input id="profile-email" className={bookFieldControl} value={profile.email} readOnly disabled />
              </div>

              <div className={fieldGrid}>
                {renderField('phoneNumber', 'Phone number', { type: 'tel', placeholder: 'Optional' })}
                {renderField('age', 'Age', { placeholder: 'Optional' })}
              </div>
              {renderField('avatarUrl', 'Avatar image URL', { type: 'url', placeholder: 'Optional' })}

              {saveError && <p className={bookError} role="alert">{saveError}</p>}
              {saveSuccess && <p className={successText} role="status">{saveSuccess}</p>}

              <div className={bookFormActions}>
                <button type="submit" className={btnPrimary} disabled={saving}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={saving}
                  onClick={() => {
                    setForm(toForm(profile));
                    setFieldErrors({});
                    setSaveError('');
                    setSaveSuccess('');
                  }}
                >
                  Reset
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
