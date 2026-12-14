import type { FormEvent } from 'react';
import { useState } from 'react';
import type { AxiosError } from 'axios';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { LegalAcknowledgment } from '../components/LegalAcknowledgment';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { useAuth } from '../contexts/AuthContext';
import { legalService } from '../services/legalService';
import { bookError, bookField, bookForm, bookFormActions, btnPrimary, btnSecondary } from '../styles/bookClasses';
import { PRIVACY_VERSION, TERMS_VERSION } from '../utils/legal';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';

// Shown to signed-in users who haven't accepted the current Terms and Privacy Policy, such as accounts created
// before acceptance was recorded or anyone after a document version changes.
export const AcceptTerms = () => {
  const { needsLegalAcceptance, markLegalAccepted, logout } = useAuth();
  const navigate = useNavigate();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!needsLegalAcceptance && !saving) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!agreed) {
      setError('You must agree to continue.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await legalService.accept({ termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION, source: 'ReAccept' });
      markLegalAccepted();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message = (err as AxiosError<{ message?: string }>).response?.data?.message;
      setError(message ?? 'Could not save your agreement. Please try again.');
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <Navbar />
      <div className="mx-auto max-w-[700px] p-8 max-md:p-4">
        <section className={panel}>
          <h1 className="m-0 mb-2 text-[2rem] text-[#333] max-md:text-[1.5rem]">Review our updated terms</h1>
          <p className="text-[#666]">
            Please review and accept the current Terms of Service and Privacy Policy to keep using QC Book Trader.
          </p>

          <form className={bookForm} onSubmit={handleSubmit} noValidate>
            <div className={bookField}>
              <LegalAcknowledgment id="accept-terms" checked={agreed} disabled={saving} onChange={setAgreed}>
                I am 18 or older and agree to the{' '}
                <Link to="/terms" target="_blank" rel="noreferrer">Terms of Service</Link> (version {TERMS_VERSION}),
                including the assumption of risk and limitation of liability, and have read the{' '}
                <Link to="/privacy" target="_blank" rel="noreferrer">Privacy Policy</Link> (version {PRIVACY_VERSION}).
              </LegalAcknowledgment>
            </div>

            {error && <p className={bookError} role="alert">{error}</p>}

            <div className={bookFormActions}>
              <button type="submit" className={btnPrimary} disabled={saving}>
                {saving ? 'Saving...' : 'Agree and continue'}
              </button>
              <button type="button" className={btnSecondary} onClick={handleLogout} disabled={saving}>
                Log out
              </button>
            </div>
          </form>
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};

export default AcceptTerms;
