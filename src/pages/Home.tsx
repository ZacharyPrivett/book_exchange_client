import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar';
import { SkylinePhotoCredit } from '../components/SkylinePhotoCredit';

export const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  const handleSignUp = () => {
    if (isAuthenticated) {
      navigate('/listings');
    } else {
      navigate('/signup');
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <section className="relative flex items-center justify-between gap-12 min-h-[560px] px-8 py-16 text-white bg-qc-hero bg-cover bg-[position:center_70%] bg-no-repeat max-md:flex-col max-md:px-6 max-md:py-12 max-md:text-center">
        <div className="mx-auto w-full max-w-[1200px]">
          <div className="max-w-[600px] max-md:mx-auto">
            <h1 className="m-0 mb-4 text-[3rem] font-bold leading-[1.2] max-md:text-[2rem]">
              Welcome to Queen City Book Trader
            </h1>
            <p className="mb-8 text-[1.25rem] opacity-95 max-md:text-[1rem]">
              Exchange books with fellow readers in the Queen City community
            </p>
            <button className="cursor-pointer rounded-[50px] border-0 bg-qc-gold px-10 py-4 text-[1.1rem] font-semibold text-qc-navy shadow-[0_4px_15px_rgba(0,0,0,0.3)] [transition:all_0.3s] hover:-translate-y-[3px] hover:shadow-[0_6px_20px_rgba(0,0,0,0.4)]" onClick={handleGetStarted}>
              {isAuthenticated ? 'Go to Dashboard' : 'Get Started'}
            </button>
          </div>
        </div>
        {/* <div className="hero-image">
          <div className="book-stack">
            <div className="book book-1">📖</div>
            <div className="book book-2">📚</div>
            <div className="book book-3">📕</div>
          </div>
        </div> */}
        <SkylinePhotoCredit />
      </section>

      <section className="mx-auto max-w-[1200px] px-8 py-16">
        <h2 className="mb-12 text-center text-[2.5rem] text-[#333] max-md:text-[2rem]">Why Choose QC Book Trader?</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-8 max-md:grid-cols-[1fr]">
          <div className="rounded-[12px] bg-[#f8f9fa] p-8 text-center [transition:all_0.3s] hover:-translate-y-[8px] hover:shadow-[0_10px_30px_rgba(0,0,0,0.1)]">
            <div className="mb-4 text-[3.5rem]">🔄</div>
            <h3 className="m-0 mb-2 text-[1.5rem] text-qc-accent">Easy Exchanges</h3>
            <p className="leading-[1.6] text-[#666]">Simple and secure book trading with local readers</p>
          </div>
          <div className="rounded-[12px] bg-[#f8f9fa] p-8 text-center [transition:all_0.3s] hover:-translate-y-[8px] hover:shadow-[0_10px_30px_rgba(0,0,0,0.1)]">
            <div className="mb-4 text-[3.5rem]">🌍</div>
            <h3 className="m-0 mb-2 text-[1.5rem] text-qc-accent">Local Community</h3>
            <p className="leading-[1.6] text-[#666]">Connect with book lovers in the Queen City area</p>
          </div>
          <div className="rounded-[12px] bg-[#f8f9fa] p-8 text-center [transition:all_0.3s] hover:-translate-y-[8px] hover:shadow-[0_10px_30px_rgba(0,0,0,0.1)]">
            <div className="mb-4 text-[3.5rem]">💰</div>
            <h3 className="m-0 mb-2 text-[1.5rem] text-qc-accent">Save Money</h3>
            <p className="leading-[1.6] text-[#666]">Get the books you want without breaking the bank</p>
          </div>
          <div className="rounded-[12px] bg-[#f8f9fa] p-8 text-center [transition:all_0.3s] hover:-translate-y-[8px] hover:shadow-[0_10px_30px_rgba(0,0,0,0.1)]">
            <div className="mb-4 text-[3.5rem]">🌱</div>
            <h3 className="m-0 mb-2 text-[1.5rem] text-qc-accent">Eco-Friendly</h3>
            <p className="leading-[1.6] text-[#666]">Reduce waste by giving books a second life</p>
          </div>
        </div>
      </section>

      <section className="bg-[#f8f9fa] px-8 py-16">
        <h2 className="mb-12 text-center text-[2.5rem] text-[#333] max-md:text-[2rem]">How It Works</h2>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-8 max-md:flex-col">
          <div className="max-w-[300px] min-w-[200px] flex-1 rounded-[12px] bg-white p-8 text-center shadow-[0_4px_15px_rgba(0,0,0,0.1)]">
            <div className="mx-auto mb-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-qc-dusk text-[1.75rem] font-bold text-white">1</div>
            <h3 className="m-0 mb-2 text-[1.25rem] text-[#333]">List Your Books</h3>
            <p className="leading-[1.6] text-[#666]">Add books you're willing to exchange to your collection</p>
          </div>
          <div className="text-[2rem] font-bold text-qc-accent max-md:hidden">→</div>
          <div className="max-w-[300px] min-w-[200px] flex-1 rounded-[12px] bg-white p-8 text-center shadow-[0_4px_15px_rgba(0,0,0,0.1)]">
            <div className="mx-auto mb-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-qc-dusk text-[1.75rem] font-bold text-white">2</div>
            <h3 className="m-0 mb-2 text-[1.25rem] text-[#333]">Browse & Match</h3>
            <p className="leading-[1.6] text-[#666]">Find books you want from other members' collections</p>
          </div>
          <div className="text-[2rem] font-bold text-qc-accent max-md:hidden">→</div>
          <div className="max-w-[300px] min-w-[200px] flex-1 rounded-[12px] bg-white p-8 text-center shadow-[0_4px_15px_rgba(0,0,0,0.1)]">
            <div className="mx-auto mb-4 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-qc-dusk text-[1.75rem] font-bold text-white">3</div>
            <h3 className="m-0 mb-2 text-[1.25rem] text-[#333]">Exchange</h3>
            <p className="leading-[1.6] text-[#666]">Connect with members and arrange your book swap</p>
          </div>
        </div>
      </section>

      <section className="relative bg-qc-hero bg-cover bg-center bg-no-repeat px-8 py-16 text-center text-white">
        <h2 className="m-0 mb-4 text-[2.5rem] text-white max-md:text-[2rem]">Ready to Start Trading?</h2>
        <p className="mb-8 text-[1.25rem] opacity-95">Join our community of book lovers today!</p>
        <button className="cursor-pointer rounded-[50px] border-0 bg-qc-gold px-10 py-4 text-[1.1rem] font-semibold text-qc-navy [transition:all_0.3s] hover:-translate-y-[3px] hover:shadow-[0_6px_20px_rgba(0,0,0,0.3)]" onClick={handleSignUp}>
          {isAuthenticated ? 'Browse Books' : 'Sign Up Now'}
        </button>
      </section>

      <footer className="bg-qc-navy p-8 text-center text-white">
        <p className="opacity-80">&copy; 2026 QC Book Trader. All rights reserved.</p>
      </footer>
    </div>
  );
};
