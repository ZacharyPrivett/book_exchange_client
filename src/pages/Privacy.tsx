import { Link } from 'react-router-dom';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { PRIVACY_VERSION } from '../utils/legal';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sectionTitle = 'm-0 mb-2 mt-6 text-[1.2rem] text-[#333]';
const paragraph = 'm-0 mb-3 leading-relaxed text-[#555]';
const list = 'm-0 mb-3 list-disc pl-6 leading-relaxed text-[#555]';

export const Privacy = () => (
  <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
    <div className="mx-auto max-w-[800px] p-8 max-md:p-4">
      <section className={`${panel} mb-8`}>
        <Link to="/finish-setup" className="text-[0.9rem] font-semibold text-qc-accent no-underline hover:underline">
          ← Back to QC Book Trader
        </Link>
        <h1 className="m-0 mb-2 mt-4 text-[2rem] text-[#333] max-md:text-[1.5rem]">Privacy Policy</h1>
        <p className="m-0 text-[0.9rem] text-[#999]">
          Version {PRIVACY_VERSION}. Draft, pending legal review before launch.
        </p>
      </section>

      <section className={panel}>
        <h2 className={sectionTitle}>1. Scope</h2>
        <p className={paragraph}>
          QC Book Trader is a free service for book traders in the Charlotte, North Carolina area. This policy
          explains what information we collect, why we collect it, and who can see it.
        </p>

        <h2 className={sectionTitle}>2. Information we collect</h2>
        <ul className={list}>
          <li>Account details: first name, last name, username, email address, and a password (stored only as a salted hash, never in plain text).</li>
          <li>Optional profile details: phone number, age, date of birth, avatar image URL, and bio.</li>
          <li>Sign-in details if you use Google or Microsoft sign-in, as those providers share them with us.</li>
          <li>Activity on the site: book listings, your library, reviews, friends, blocks, trade requests and messages, direct messages, and reports.</li>
          <li>Your privacy settings.</li>
        </ul>

        <h2 className={sectionTitle}>3. How we use your information</h2>
        <p className={paragraph}>
          We use your information to run your account, show your listings and profile to the people you choose,
          arrange trades, keep the community safe, respond to reports, and check that members meet our age
          requirement. We do not sell your personal information, and we do not use it for advertising.
        </p>

        <h2 className={sectionTitle}>4. Who can see your information</h2>
        <ul className={list}>
          <li>Other members see your username, and the parts of your profile (library, listings, reviews, friends) that you allow in your privacy settings.</li>
          <li>Your phone number and email address are never shown on your public profile.</li>
          <li>Service providers that host our database, servers, and email deliver the information needed to run the site, under obligations to protect it.</li>
          <li>We may disclose information when required by law or to respond to a valid legal process, or to protect someone's safety.</li>
        </ul>

        <h2 className={sectionTitle}>5. Trade records and reports</h2>
        <p className={paragraph}>
          When a trade is completed or cancelled, its record is kept so both members can see their history. Reports
          filed about a trade or member are kept so we can review safety concerns. If you delete your account, we
          keep these trade records and reports, but they no longer show your name, email, or other profile details.
        </p>

        <h2 className={sectionTitle}>6. Your choices and deleting your account</h2>
        <p className={paragraph}>
          You can edit your profile and change your privacy settings at any time. You can block other members from
          their profile page, and you can report a trade from the trade screen. You can delete your account from
          your Profile page. When you delete your account,
          we remove your profile, listings, library, reviews, friends, and messages, erase your email and password,
          and sign you out. Deletion cannot be undone.
        </p>

        <h2 className={sectionTitle}>7. Keeping your information safe</h2>
        <p className={paragraph}>
          We store passwords as salted hashes and limit access to personal information. No system is perfectly
          secure. If we learn of a security breach that affects your personal information, we will notify you and
          take steps to protect your account, as required by North Carolina law.
        </p>

        <h2 className={sectionTitle}>8. Children</h2>
        <p className={paragraph}>
          QC Book Trader is for adults. You must be at least 18 years old to create an account. We do not knowingly
          collect information from anyone under 18. If we learn that we have, we will delete it.
        </p>

        <h2 className={sectionTitle}>9. Changes and contact</h2>
        <p className={paragraph}>
          We may update this policy. If a change is material, we will ask you to review it. Questions about your
          information, or requests for access, should be sent to the contact address listed in the app.
        </p>
      </section>
    </div>
    <SkylinePhotoCredit fixed />
  </div>
);
