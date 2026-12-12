import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navLink =
  'text-[1rem] font-medium text-white no-underline [transition:opacity_0.3s_ease] hover:opacity-80 hover:underline max-md:text-[0.9rem]';
const btnBase =
  'inline-flex cursor-pointer items-center rounded-[20px] px-6 py-2 font-semibold no-underline [transition:all_0.3s_ease] hover:-translate-y-[2px] hover:shadow-[0_4px_8px_rgba(0,0,0,0.2)]';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-[100] bg-qc-dusk shadow-[0_2px_8px_rgba(0,0,0,0.1)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-8 py-4 max-md:flex-col max-md:gap-4">
        <div>
          <Link to="/" className="text-[inherit] no-underline">
            <h2 className="m-0 text-[1.5rem] font-semibold text-white">QC Book Trader</h2>
          </Link>
        </div>

        <ul className="m-0 flex list-none gap-8 p-0 max-md:gap-4">
          {isAuthenticated && (
            <>
              <li><Link to="/dashboard" className={navLink}>Dashboard</Link></li>
              <li><Link to="/books" className={navLink}>Books</Link></li>
              <li><a href="#exchange" className={navLink}>Exchange</a></li>
              <li><Link to="/users" className={navLink}>Members</Link></li>
              <li><Link to="/friends" className={navLink}>Friends</Link></li>
              <li><Link to="/messages" className={navLink}>Messages</Link></li>
            </>
          )}
        </ul>

        <div className="flex items-center">
          {isAuthenticated ? (
            <div
              ref={menuRef}
              className="relative text-white"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
              }}
            >
              <button
                ref={menuButtonRef}
                type="button"
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? menuId : undefined}
                onClick={() => setMenuOpen((open) => !open)}
                className={`${btnBase} border-none bg-[rgba(255,255,255,0.2)] text-white hover:bg-[rgba(255,255,255,0.3)]`}
              >
                {user?.displayName} <span aria-hidden="true" className="ml-2">&#9662;</span>
              </button>
              {menuOpen && (
                <div
                  id={menuId}
                  className="absolute right-0 top-full z-10 mt-2 w-[min(16rem,calc(100vw-2rem))] rounded-[12px] bg-white p-2 text-qc-navy shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
                >
                  <ul className="m-0 list-none p-0 text-sm text-qc-navy">
                    <li>
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-[8px] px-3 py-2 font-semibold text-qc-navy no-underline hover:bg-[#f4f3ec]"
                      >
                        Profile
                      </Link>
                    </li>
                  </ul>
                  <p className="px-3 py-2 text-sm font-semibold text-[#666]">Coming soon</p>
                  <ul className="m-0 list-none p-0 text-sm text-[#666]">
                    <li className="px-3 py-2">Appearance: Light / Dark / System</li>
                    <li className="px-3 py-2">Settings</li>
                    <li className="px-3 py-2">Help &amp; safety</li>
                  </ul>
                  <div className="my-2 border-0 border-t border-solid border-[#e5e4e7]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full cursor-pointer rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-sm font-semibold text-qc-navy hover:bg-[#f4f3ec] focus-visible:outline-2 focus-visible:outline-qc-purple"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className={`${btnBase} border-[1.5px] border-solid border-[rgba(255,255,255,0.6)] bg-[rgba(255,255,255,0.15)] text-white hover:bg-[rgba(255,255,255,0.25)]`}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className={`${btnBase} bg-qc-gold text-qc-navy hover:bg-[#ffbb57]`}
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
