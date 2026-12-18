import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';

const STEPS = [
  { title: "List what you've read", text: "Add books to your library and mark the copies you're happy to trade." },
  { title: 'Find your next one', text: 'Search the books other Charlotte readers have listed, or check what your friends have.' },
  { title: 'Meet and swap', text: "Chat, agree on a spot, and hand the books over. Give them back when you're both done." },
];

const FEATURES = [
  {
    title: 'Rate and review',
    text: 'Score the books you finish out of 10, write a few words, and see what other readers thought before you pick one up.',
  },
  {
    title: 'Track your library',
    text: "Keep a shelf of what you want to read, what you're reading, and what you've read, and which copies you own.",
  },
  {
    title: 'Follow your friends',
    text: 'Add friends to see what they list, review, and finish, and message them directly.',
  },
  {
    title: 'Trade with confidence',
    text: 'Every trade has its own chat and a step-by-step checklist, so both of you always know what happens next.',
  },
];

const goldButton =
  'cursor-pointer rounded-full border-0 bg-qc-gold px-8 py-[0.85rem] text-[1.05rem] font-extrabold text-qc-navy no-underline shadow-[0_4px_15px_rgba(0,0,0,0.3)] [font-family:inherit] [transition:translate_0.2s,box-shadow_0.2s] hover:-translate-y-[2px] hover:shadow-[0_6px_20px_rgba(0,0,0,0.4)]';
const ghostButton =
  'cursor-pointer rounded-full border-[1.5px] border-solid border-white/70 bg-transparent px-8 py-[0.8rem] text-[1.05rem] font-bold text-white no-underline [font-family:inherit] [transition:background_0.2s] hover:bg-white/15';
const gradientNumber =
  'm-0 bg-qc-dusk bg-clip-text text-[4.5rem] leading-none font-black text-transparent max-md:text-[3.5rem]';

export const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const start = () => navigate(isAuthenticated ? '/dashboard' : '/signup');
  const browse = () => navigate(isAuthenticated ? '/listings' : '/login');

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <section className="relative bg-qc-hero bg-cover bg-[position:center_70%] bg-no-repeat px-8 py-24 text-white max-md:px-6 max-md:py-16">
        <div className="mx-auto max-w-[1100px]">
          <div className="max-w-[720px]">
            <h1 className="m-0 text-[3.5rem] leading-[1.08] font-extrabold tracking-[-0.5px] max-md:text-[2.4rem]">
              Swap, review, and discover books across Charlotte.
            </h1>
            <p className="mt-5 mb-8 text-[1.25rem] leading-[1.55] text-white/90 max-md:text-[1.05rem]">
              Trade the books you've finished for ones you haven't, rate and review what you read, keep track of your
              library, and see what your friends are reading. Free and local.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={goldButton} onClick={start}>
                {isAuthenticated ? 'Go to your dashboard' : 'Get started'}
              </button>
              <button type="button" className={ghostButton} onClick={browse}>
                Browse books
              </button>
            </div>
          </div>
        </div>
        <SkylinePhotoCredit />
      </section>

      <section className="mx-auto max-w-[1100px] px-8 py-20 max-md:px-6 max-md:py-14" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="m-0 mb-10 text-[2.2rem] text-[#222] max-md:text-[1.8rem]">How trading works</h2>
        <ol className="m-0 grid list-none grid-cols-3 gap-10 p-0 max-md:grid-cols-1 max-md:gap-8">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <p className={gradientNumber} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </p>
              <h3 className="m-0 mt-2 mb-1 text-[1.3rem] text-[#222]">{step.title}</h3>
              <p className="m-0 leading-[1.6] text-[#666]">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-[#faf8f5] px-8 py-20 max-md:px-6 max-md:py-14" aria-labelledby="more-than-swap">
        <div className="mx-auto max-w-[1100px]">
          <p className="m-0 mb-2 text-[0.8rem] font-extrabold tracking-[1.4px] text-qc-magenta uppercase">
            More than a book swap
          </p>
          <h2 id="more-than-swap" className="m-0 mb-10 max-w-[640px] text-[2.2rem] leading-[1.2] text-[#222] max-md:text-[1.8rem]">
            A home for everything you read.
          </h2>
          <ul className="m-0 grid list-none grid-cols-2 gap-6 p-0 max-md:grid-cols-1">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="relative overflow-hidden rounded-[12px] bg-white px-7 pt-8 pb-7 shadow-[0_4px_14px_rgba(0,0,0,0.06)] before:absolute before:inset-x-0 before:top-0 before:h-[5px] before:bg-qc-dusk before:content-['']"
              >
                <h3 className="m-0 mb-2 text-[1.25rem] text-[#222]">{feature.title}</h3>
                <p className="m-0 leading-[1.6] text-[#666]">{feature.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative bg-qc-hero bg-cover bg-center bg-no-repeat px-8 py-16 text-white max-md:px-6">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-8 max-md:flex-col max-md:text-center">
          <div>
            <h2 className="m-0 text-[2rem] leading-[1.2] text-white max-md:text-[1.6rem]">
              Your next favourite book is already in Charlotte.
            </h2>
            <p className="m-0 mt-2 text-white/85">Join free in under a minute.</p>
          </div>
          <button type="button" className={`${goldButton} shrink-0`} onClick={start}>
            {isAuthenticated ? 'Go to your dashboard' : 'Create an account'}
          </button>
        </div>
      </section>

      <footer className="bg-qc-navy px-8 py-6 text-center text-[0.9rem] text-white/75">
        <p className="m-0">
          &copy; 2026 QC Book Trader ·{' '}
          <Link to="/privacy" className="text-white/75 underline hover:text-white">Privacy</Link> ·{' '}
          <Link to="/terms" className="text-white/75 underline hover:text-white">Terms</Link>
        </p>
      </footer>
    </div>
  );
};
