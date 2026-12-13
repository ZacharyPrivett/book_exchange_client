import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';
import { TERMS_VERSION } from '../utils/legal';

const panel = 'rounded-[12px] bg-white p-8 shadow-[0_4px_6px_rgba(0,0,0,0.1)] max-md:p-5';
const sectionTitle = 'm-0 mb-2 mt-6 text-[1.2rem] text-[#333]';
const paragraph = 'm-0 mb-3 leading-relaxed text-[#555]';
const list = 'm-0 mb-3 list-disc pl-6 leading-relaxed text-[#555]';

export const Terms = () => {
  const { hash } = useLocation();

  // Router doesn't scroll to #anchors on its own, so the safety link lands on its section.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="relative min-h-screen bg-qc-hero bg-cover bg-center bg-no-repeat bg-fixed max-md:bg-scroll">
      <div className="mx-auto max-w-[800px] p-8 max-md:p-4">
        <section className={`${panel} mb-8`}>
          <Link to="/" className="text-[0.9rem] font-semibold text-qc-accent no-underline hover:underline">
            ← Back to QC Book Trader
          </Link>
          <h1 className="m-0 mb-2 mt-4 text-[2rem] text-[#333] max-md:text-[1.5rem]">Terms of Service</h1>
          <p className="m-0 text-[0.9rem] text-[#999]">
            Version {TERMS_VERSION}. Draft, pending legal review before launch.
          </p>
        </section>

        <section className={panel}>
          <h2 className={sectionTitle}>1. Eligibility</h2>
          <p className={paragraph}>
            You must be at least 18 years old to create an account. By creating an account you confirm that the
            information you provide is accurate.
          </p>

          <h2 className={sectionTitle}>2. What QC Book Trader does</h2>
          <p className={paragraph}>
            QC Book Trader lets members list books, find trading partners, and arrange exchanges. It is free to use and
            is intended for members in the Charlotte, North Carolina area. We are not a party to any trade, we do not
            take possession of books, and we do not verify members' identities, backgrounds, or the ownership or
            condition of listed books.
          </p>

          <h2 className={sectionTitle}>3. Meeting other members and assumption of risk</h2>
          <p className={paragraph}>
            Exchanges happen in person between members. You meet other members at your own risk. You are responsible
            for your decisions, your personal safety, and your belongings.
          </p>

          <h2 id="safety" className={sectionTitle}>4. Safety guidelines</h2>
          <p className={paragraph}>Before you meet anyone, follow these guidelines:</p>
          <ul className={list}>
            <li>Meet only in a public place with other people around, such as a library or a coffee shop, during daytime hours.</li>
            <li>Tell a friend or family member where you're going and when you expect to be back.</li>
            <li>Bring a friend if you can.</li>
            <li>Don't share your home address, and don't go to or invite someone to a home.</li>
            <li>Never send money, deposits, or financial information to another member.</li>
            <li>Trust your instincts. Leave any meetup that feels unsafe. Use the Report link on a trade, or block the member from their profile, and tell us what happened.</li>
            <li>In an emergency, call 911.</li>
          </ul>

          <h2 className={sectionTitle}>5. Limitation of liability</h2>
          <p className={paragraph}>
            To the fullest extent permitted by law, QC Book Trader and its operators are not liable for theft, loss,
            or damage to books or other property; personal injury; disputes between members; or misrepresentations
            made by members. Our total liability for any claim is limited to the greater of $100 or the amount you
            paid us in the 12 months before the claim.
          </p>
          <p className={paragraph}>
            Nothing in these Terms limits liability that cannot be limited under North Carolina law, including
            liability for gross negligence or intentional misconduct.
          </p>

          <h2 className={sectionTitle}>6. Prohibited conduct</h2>
          <p className={paragraph}>You agree not to:</p>
          <ul className={list}>
            <li>Harass, threaten, or endanger other members.</li>
            <li>Offer or trade stolen books or misrepresent a book's ownership or condition.</li>
            <li>Commit fraud or impersonate another person.</li>
            <li>Use the platform for any illegal purpose.</li>
          </ul>

          <h2 className={sectionTitle}>7. Indemnification</h2>
          <p className={paragraph}>
            You agree to defend and hold harmless QC Book Trader and its operators from claims arising from your use
            of the platform, your trades, or your violation of these Terms.
          </p>

          <h2 className={sectionTitle}>8. Account suspension and deletion</h2>
          <p className={paragraph}>
            We may suspend or terminate accounts that violate these Terms or put other members at risk. You may delete
            your account at any time from your Profile page. Trade records and reports are kept as described in our{' '}
            <Link to="/privacy" className="text-qc-accent hover:underline">Privacy Policy</Link>.
          </p>


          <h2 className={sectionTitle}>9. Governing law</h2>
          <p className={paragraph}>
            These Terms are governed by the laws of the State of North Carolina. Disputes will be brought in the state
            or federal courts located in Mecklenburg County, North Carolina.
          </p>

          <h2 className={sectionTitle}>10. Changes</h2>
          <p className={paragraph}>
            We may update these Terms. When a change is material, we will ask you to accept the updated version.
          </p>
        </section>
      </div>
      <SkylinePhotoCredit fixed />
    </div>
  );
};
