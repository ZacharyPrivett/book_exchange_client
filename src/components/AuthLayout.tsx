import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SkylinePhotoCredit } from './SkylinePhotoCredit';

interface AuthLayoutProps {
  children: ReactNode;
}

export const AuthLayout = ({ children }: AuthLayoutProps) => {
  return (
    <div className="flex min-h-screen">
      {/* Desktop-only brand panel; hidden at 960px and below. */}
      <div className="relative flex max-w-[560px] flex-[0_0_42%] flex-col justify-between overflow-hidden bg-qc-hero bg-cover bg-center bg-no-repeat p-12 text-white max-[960px]:hidden">
        <Link to="/" className="inline-flex items-center gap-2 text-[1.25rem] font-bold text-white no-underline">
          {/* <span className="auth-brand-emoji">📚</span> */}
          <span>Queen City Book Trader</span>
        </Link>

        <div>
          <h1 className="m-0 mb-4 text-[2.25rem] leading-[1.25] font-bold text-white">Give your books a second story.</h1>
          <p className="m-0 max-w-[380px] text-[1.05rem] opacity-90">
            Join a community of local readers swapping books across the Queen City.
          </p>
        </div>

        {/* <div className="auth-brand-float" aria-hidden="true">
          <div className="auth-float-book auth-float-1">📖</div>
          <div className="auth-float-book auth-float-2">📚</div>
          <div className="auth-float-book auth-float-3">📕</div>
        </div> */}

        <SkylinePhotoCredit />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center bg-[#fafafa] px-6 py-10 max-[960px]:bg-white">
        <Link
          to="/"
          className="mb-6 hidden items-center gap-2 text-[1.15rem] font-bold text-[#333] no-underline max-[960px]:inline-flex"
        >
          📚 QC Book Trader
        </Link>
        <div className="w-full max-w-[440px]">{children}</div>
      </div>
    </div>
  );
};
