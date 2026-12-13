import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { AxiosError } from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/profileService';
import type { BlockedUser, MessagePermission, ProfileVisibility, UserPrivacySettings, UserProfile } from '../types/profile';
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

const visibilityOptions: { value: ProfileVisibility; label: string }[] = [
  { value: 'Everyone', label: 'Everyone' },
  { value: 'Friends', label: 'Friends only' },
  { value: 'OnlyMe', label: 'Only me' },
];

const messagePermissionOptions: { value: MessagePermission; label: string }[] = [
  { value: 'Friends', label: 'Friends only' },
  { value: 'Everyone', label: 'Everyone' },
  { value: 'Nobody', label: 'Nobody' },
];

const privacyFields: { key: 'libraryVisibility' | 'listingsVisibility' | 'reviewsVisibility' | 'friendsVisibility'; label: string }[] = [
  { key: 'libraryVisibility', label: 'Library' },
  { key: 'listingsVisibility', label: 'Listings' },
  { key: 'reviewsVisibility', label: 'Reviews' },
  { key: 'friendsVisibility', label: 'Friends list' },
];

const toForm = (profile: UserProfile): ProfileForm => ({
  firstName: profile.firstName,
  lastName: profile.lastName,
  displayName: profile.displayName,
  phoneNumber: profile.phoneNumber ?? '',
  avatarUrl: profile.avatarUrl ?? '',
  age: profile.age ?? '',
});

export const Profile = () => {
  const { updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RequiredField, string>>>({});
  const [privacy, setPrivacy] = useState<UserPrivacySettings | null>(null);
  const [privacyLoadError, setPrivacyLoadError] = useState('');
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacyError, setPrivacyError] = useState('');
  const [privacySuccess, setPrivacySuccess] = useState('');
  const [deleteEntry, setDeleteEntry] = useState('');
  const [deleteConfirming, setDeleteConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [blockedError, setBlockedError] = useState('');
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  useEffect(() => {
    profileService
      .getBlockedUsers()
      .then(setBlockedUsers)
      .catch(() => setBlockedError('Could not load your blocked users.'));
  }, []);

  const handleUnblock = async (userId: string) => {
    setUnblockingId(userId);
    setBlockedError('');
    try {
      await profileService.unblockUser(userId);
      setBlockedUsers((current) => current.filter((user) => user.userId !== userId));
    } catch {
      setBlockedError('Could not unblock this user. Please try again.');
    } finally {
      setUnblockingId(null);
    }
  };

  useEffect(() => {
    profileService
      .getPrivacySettings()
      .then(setPrivacy)
      .catch(() => setPrivacyLoadError('Could not load your privacy settings.'));
  }, []);

  const handlePrivacyChange = (key: keyof UserPrivacySettings) => (event: ChangeEvent<HTMLSelectElement>) => {
    setPrivacy((current) =>
      current ? { ...current, [key]: event.target.value as UserPrivacySettings[keyof UserPrivacySettings] } : current,
    );
    setPrivacySuccess('');
  };

  const handlePrivacySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!privacy) return;

    setPrivacySaving(true);
    setPrivacyError('');
    setPrivacySuccess('');
    try {
      setPrivacy(await profileService.updatePrivacySettings(privacy));
      setPrivacySuccess('Privacy settings saved.');
    } catch {
      setPrivacyError('Could not save your privacy settings. Please try again.');
    } finally {
      setPrivacySaving(false);
    }
  };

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

  const handleDeleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Accounts without a password (Google/Microsoft sign-in) confirm by typing DELETE, matching the backend rule.
    const hasPassword = profile?.hasPassword ?? true;
    if (hasPassword && !deleteEntry) {
      setDeleteError('Enter your password to delete your account.');
      return;
    }
    if (!hasPassword && deleteEntry !== 'DELETE') {
      setDeleteError('Type DELETE in capital letters to confirm.');
      return;
    }

    setDeleting(true);
    setDeleteError('');
    try {
      await profileService.deleteMyAccount(hasPassword ? { password: deleteEntry } : { confirmation: deleteEntry });
      logout();
      navigate('/', { replace: true });
    } catch (error) {
      const message = (error as AxiosError<{ message?: string }>).response?.data?.message;
      setDeleteError(message ?? 'Could not delete your account. Check your details and try again.');
    } finally {
      setDeleting(false);
    }
  };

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

        <section className={`${panel} mt-8`}>
          <h2 className={sectionTitle}>Privacy</h2>
          <p className="mb-6 text-[#666]">Choose who can see each section of your profile and who can message you.</p>
          {!privacy && !privacyLoadError && <p className="text-[#777]">Loading privacy settings...</p>}
          {privacyLoadError && <p className={bookError}>{privacyLoadError}</p>}

          {privacy && (
            <form className={bookForm} onSubmit={handlePrivacySubmit}>
              {privacyFields.map(({ key, label }) => (
                <div key={key} className={bookField}>
                  <label htmlFor={`privacy-${key}`}>{label}</label>
                  <select
                    id={`privacy-${key}`}
                    className={bookFieldControl}
                    value={privacy[key]}
                    onChange={handlePrivacyChange(key)}
                  >
                    {visibilityOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              ))}

              <div className={bookField}>
                <label htmlFor="privacy-messagePermission">Who can message you</label>
                <select
                  id="privacy-messagePermission"
                  className={bookFieldControl}
                  value={privacy.messagePermission}
                  onChange={handlePrivacyChange('messagePermission')}
                >
                  {messagePermissionOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              {privacyError && <p className={bookError} role="alert">{privacyError}</p>}
              {privacySuccess && <p className={successText} role="status">{privacySuccess}</p>}

              <div className={bookFormActions}>
                <button type="submit" className={btnPrimary} disabled={privacySaving}>
                  {privacySaving ? 'Saving...' : 'Save privacy settings'}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className={`${panel} mt-8`}>
          <h2 className={sectionTitle}>Blocked users</h2>
          <p className="mb-4 text-[#666]">People you've blocked can't see your profile or message you.</p>
          {blockedError && <p className={bookError} role="alert">{blockedError}</p>}
          {blockedUsers.length === 0 && !blockedError && <p className="text-[#777]">You haven't blocked anyone.</p>}
          {blockedUsers.length > 0 && (
            <ul className="m-0 list-none space-y-3 p-0">
              {blockedUsers.map((user) => (
                <li key={user.userId} className="flex items-center justify-between gap-4">
                  <span className="text-[#333]">{user.displayName}</span>
                  <button
                    type="button"
                    className={btnSecondary}
                    disabled={unblockingId !== null}
                    onClick={() => void handleUnblock(user.userId)}
                  >
                    {unblockingId === user.userId ? 'Unblocking...' : 'Unblock'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${panel} mt-8`}>
          <h2 className={sectionTitle}>Delete account</h2>
          <p className="mb-4 text-[#666]">
            Deleting your account removes your profile, listings, library, reviews, friends, and messages. Your
            email and password are erased, and you will be signed out. Trade records and any reports are kept for
            safety and legal reasons. This cannot be undone.
          </p>
          {!deleteConfirming ? (
            <button type="button" className={btnSecondary} onClick={() => setDeleteConfirming(true)}>
              Delete my account
            </button>
          ) : (
            <form className={bookForm} onSubmit={handleDeleteAccount} noValidate>
              <div className={bookField}>
                {profile?.hasPassword === false ? (
                  <>
                    <label htmlFor="delete-confirmation">Type DELETE to confirm *</label>
                    <input
                      id="delete-confirmation"
                      autoComplete="off"
                      className={bookFieldControl}
                      value={deleteEntry}
                      onChange={(event) => setDeleteEntry(event.target.value)}
                    />
                  </>
                ) : (
                  <>
                    <label htmlFor="delete-password">Enter your password to confirm *</label>
                    <input
                      id="delete-password"
                      type="password"
                      autoComplete="current-password"
                      className={bookFieldControl}
                      value={deleteEntry}
                      onChange={(event) => setDeleteEntry(event.target.value)}
                    />
                  </>
                )}
              </div>
              {deleteError && <p className={bookError} role="alert">{deleteError}</p>}
              <div className={bookFormActions}>
                <button type="submit" className={btnPrimary} disabled={deleting}>
                  {deleting ? 'Deleting...' : 'Permanently delete account'}
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={deleting}
                  onClick={() => {
                    setDeleteConfirming(false);
                    setDeleteEntry('');
                    setDeleteError('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        <p className="mt-8 text-center text-sm text-[#666]">
          <Link to="/privacy" className="underline">Privacy policy</Link>
          {' · '}
          <Link to="/terms" className="underline">Terms of service</Link>
        </p>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
