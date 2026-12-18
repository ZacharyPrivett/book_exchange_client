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

const panel = 'rounded-[12px] bg-white p-6 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sectionTitle = 'm-0 mb-1 text-[1.3rem] text-[#333]';
const sectionHint = 'm-0 mb-4 text-[0.9rem] text-[#777]';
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
  { value: 'Friends', label: 'Friends' },
  { value: 'OnlyMe', label: 'Only me' },
];

const messagePermissionOptions: { value: MessagePermission; label: string }[] = [
  { value: 'Everyone', label: 'Everyone' },
  { value: 'Friends', label: 'Friends' },
  { value: 'Nobody', label: 'Nobody' },
];

const privacyFields: { key: 'libraryVisibility' | 'listingsVisibility' | 'reviewsVisibility' | 'friendsVisibility'; label: string; hint: string }[] = [
  { key: 'libraryVisibility', label: 'Library', hint: "Books you've read, are reading, or want to read" },
  { key: 'listingsVisibility', label: 'Listings', hint: "Books you've put up for trade" },
  { key: 'reviewsVisibility', label: 'Reviews', hint: 'Your ratings and reviews' },
  { key: 'friendsVisibility', label: 'Friends list', hint: 'Who you are friends with' },
];

const accountRow =
  'flex items-center justify-between gap-4 border-0 border-t border-solid border-[#f0f0f0] py-3 first:border-t-0 first:pt-0';
const dangerButton =
  'inline-block cursor-pointer whitespace-nowrap rounded-[8px] border-2 border-solid border-[#f3b8b2] bg-white px-[1.1rem] py-[0.45rem] font-semibold text-[#b42318] [font-family:inherit] [font-size:inherit] enabled:hover:bg-[#fff6f5] disabled:cursor-not-allowed disabled:opacity-60';

interface PillToggleProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

// Segmented control for one privacy setting.
const PillToggle = <T extends string>({ label, value, options, onChange }: PillToggleProps<T>) => (
  <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 overflow-hidden rounded-full border-[1.5px] border-solid border-[#d8d8d8]">
    {options.map((option, index) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={value === option.value}
        onClick={() => onChange(option.value)}
        className={`cursor-pointer border-0 px-3 py-[0.3rem] text-[0.8rem] font-bold whitespace-nowrap [font-family:inherit] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-qc-accent ${
          index > 0 ? 'border-l border-solid border-l-[#e5e5e5]' : ''
        } ${value === option.value ? 'bg-qc-indigo text-white' : 'bg-white text-[#777] hover:bg-[#f5f5f5]'}`}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const toForm = (profile: UserProfile): ProfileForm => ({
  firstName: profile.firstName,
  lastName: profile.lastName,
  displayName: profile.displayName,
  phoneNumber: profile.phoneNumber ?? '',
  avatarUrl: profile.avatarUrl ?? '',
  age: profile.age ?? '',
});

export const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [showBlocked, setShowBlocked] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RequiredField, string>>>({});
  const [privacy, setPrivacy] = useState<UserPrivacySettings | null>(null);
  const [savedPrivacy, setSavedPrivacy] = useState<UserPrivacySettings | null>(null);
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
      .then((settings) => {
        setPrivacy(settings);
        setSavedPrivacy(settings);
      })
      .catch(() => setPrivacyLoadError('Could not load your privacy settings.'));
  }, []);

  const handlePrivacyChange = <K extends keyof UserPrivacySettings>(key: K, value: UserPrivacySettings[K]) => {
    setPrivacy((current) => (current ? { ...current, [key]: value } : current));
    setPrivacySuccess('');
  };

  const handlePrivacySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!privacy) return;

    setPrivacySaving(true);
    setPrivacyError('');
    setPrivacySuccess('');
    try {
      const saved = await profileService.updatePrivacySettings(privacy);
      setPrivacy(saved);
      setSavedPrivacy(saved);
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

  const displayName = profile?.displayName ?? user?.displayName ?? '';
  const avatarUrl = profile?.avatarUrl;
  const profileDirty =
    !!profile && !!form && (Object.keys(form) as (keyof ProfileForm)[]).some((key) => form[key] !== toForm(profile)[key]);
  const privacyDirty =
    !!privacy && !!savedPrivacy && (Object.keys(privacy) as (keyof UserPrivacySettings)[]).some((key) => privacy[key] !== savedPrivacy[key]);

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[1100px] p-8 max-md:p-4">
        <header className="mb-6 flex items-center gap-6 text-white max-md:flex-col max-md:text-center">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt=""
              className="size-24 shrink-0 rounded-full object-cover shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#c9b8f0] to-[#5b3d99] text-[2.4rem] font-extrabold shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
            >
              {displayName.charAt(0).toUpperCase() || '?'}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="m-0 text-[2.4rem] leading-[1.15] max-md:text-[1.8rem]">{displayName || 'Your Profile'}</h1>
            {profile && (
              <p className="m-0 mt-1 text-white/85 [overflow-wrap:anywhere]">
                {profile.firstName} {profile.lastName} · {profile.email}
              </p>
            )}
          </div>
          {user?.userId && (
            <Link
              to={`/users/${user.userId}`}
              className="shrink-0 rounded-[8px] border-[1.5px] border-solid border-white/60 bg-white/15 px-[1.1rem] py-[0.55rem] font-semibold text-white no-underline [transition:translate_0.2s] hover:-translate-y-[2px] hover:bg-white/25"
            >
              View public profile →
            </Link>
          )}
        </header>

        <div className="grid grid-cols-2 items-start gap-6 max-lg:grid-cols-1">
          <section className={panel} aria-labelledby="profile-heading">
            <h2 id="profile-heading" className={sectionTitle}>Profile</h2>
            <p className={sectionHint}>How you appear to other book traders.</p>
            {loading && <p className="text-[#777]">Loading your profile...</p>}
            {!loading && loadError && <p className={bookError}>{loadError}</p>}

            {!loading && !loadError && profile && form && (
              <form className={`${bookForm} my-0`} onSubmit={handleSubmit} noValidate>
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

                {(profileDirty || saving) && (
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
                )}
              </form>
            )}
          </section>

          <div className="flex min-w-0 flex-col gap-6">
            <section className={panel} aria-labelledby="privacy-heading">
              <h2 id="privacy-heading" className={sectionTitle}>Privacy</h2>
              <p className={sectionHint}>Who can see each part of your profile, and who can message you.</p>
              {!privacy && !privacyLoadError && <p className="text-[#777]">Loading privacy settings...</p>}
              {privacyLoadError && <p className={bookError}>{privacyLoadError}</p>}

              {privacy && (
                <form onSubmit={handlePrivacySubmit}>
                  <ul className="m-0 list-none p-0">
                    {privacyFields.map(({ key, label, hint }) => (
                      <li key={key} className={`${accountRow} flex-wrap`}>
                        <span className="min-w-[8rem] flex-1">
                          <span className="block font-semibold text-[#333]">{label}</span>
                          <span className="block text-[0.8rem] text-[#888]">{hint}</span>
                        </span>
                        <PillToggle
                          label={`Who can see your ${label.toLowerCase()}`}
                          value={privacy[key]}
                          options={visibilityOptions}
                          onChange={(value) => handlePrivacyChange(key, value)}
                        />
                      </li>
                    ))}
                    <li className={`${accountRow} flex-wrap`}>
                      <span className="font-semibold text-[#333]">Who can message you</span>
                      <PillToggle
                        label="Who can message you"
                        value={privacy.messagePermission}
                        options={messagePermissionOptions}
                        onChange={(value) => handlePrivacyChange('messagePermission', value)}
                      />
                    </li>
                  </ul>

                  {privacyError && <p className={`${bookError} mt-3 mb-0`} role="alert">{privacyError}</p>}
                  {privacySuccess && <p className={`${successText} mt-3 mb-0`} role="status">{privacySuccess}</p>}

                  {(privacyDirty || privacySaving) && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button type="submit" className={btnPrimary} disabled={privacySaving}>
                        {privacySaving ? 'Saving...' : 'Save privacy settings'}
                      </button>
                      <button
                        type="button"
                        className={btnSecondary}
                        disabled={privacySaving}
                        onClick={() => {
                          setPrivacy(savedPrivacy);
                          setPrivacyError('');
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  )}
                </form>
              )}
            </section>

            <section className={panel} aria-labelledby="account-heading">
              <h2 id="account-heading" className={`${sectionTitle} mb-4`}>Account</h2>

              <div className={accountRow}>
                <span className="min-w-0">
                  <span className="block font-semibold text-[#333]">Blocked users</span>
                  <span className="block text-[0.85rem] text-[#888] [overflow-wrap:anywhere]">
                    {blockedUsers.length === 0
                      ? "You haven't blocked anyone."
                      : blockedUsers.map((blocked) => blocked.displayName).join(', ')}
                  </span>
                </span>
                {blockedUsers.length > 0 && (
                  <button
                    type="button"
                    className={btnSecondary}
                    aria-expanded={showBlocked}
                    onClick={() => setShowBlocked((open) => !open)}
                  >
                    {showBlocked ? 'Done' : 'Manage'}
                  </button>
                )}
              </div>
              {blockedError && <p className={`${bookError} mb-3`} role="alert">{blockedError}</p>}
              {showBlocked && blockedUsers.length > 0 && (
                <ul className="m-0 mb-3 list-none space-y-2 rounded-[8px] bg-[#fafafa] p-3">
                  {blockedUsers.map((blocked) => (
                    <li key={blocked.userId} className="flex items-center justify-between gap-4">
                      <span className="text-[#333]">{blocked.displayName}</span>
                      <button
                        type="button"
                        className={btnSecondary}
                        disabled={unblockingId !== null}
                        onClick={() => void handleUnblock(blocked.userId)}
                      >
                        {unblockingId === blocked.userId ? 'Unblocking...' : 'Unblock'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className={accountRow}>
                <span className="min-w-0">
                  <span className="block font-semibold text-[#b42318]">Delete account</span>
                  <span className="block text-[0.85rem] text-[#888]">
                    Removes your profile, listings, library, reviews, friends, and messages. Can't be undone.
                  </span>
                </span>
                {!deleteConfirming && (
                  <button type="button" className={dangerButton} onClick={() => setDeleteConfirming(true)}>
                    Delete…
                  </button>
                )}
              </div>

              {deleteConfirming && (
                <form
                  className="mt-1 flex flex-col gap-3 rounded-[8px] border-2 border-solid border-[#f3b8b2] bg-[#fff6f5] p-4"
                  onSubmit={handleDeleteAccount}
                  noValidate
                >
                  <p className="m-0 text-[0.85rem] text-[#666]">
                    Your email and password are erased, and you will be signed out. Trade records and any reports are
                    kept for safety and legal reasons.
                  </p>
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
                  {deleteError && <p className={`${bookError} m-0`} role="alert">{deleteError}</p>}
                  <div className="flex flex-wrap gap-3">
                    <button type="submit" className={dangerButton} disabled={deleting}>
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
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-white/80">
          <Link to="/privacy" className="text-white underline">Privacy policy</Link>
          {' · '}
          <Link to="/terms" className="text-white underline">Terms of service</Link>
        </p>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
