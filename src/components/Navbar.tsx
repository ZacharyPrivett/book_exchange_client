import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const navLink =
  'text-[1rem] font-medium text-white no-underline [transition:opacity_0.3s_ease] hover:opacity-80 hover:underline max-md:text-[0.9rem]';
const btnBase =
  'inline-flex cursor-pointer items-center rounded-[20px] px-6 py-2 font-semibold no-underline [transition:all_0.3s_ease] hover:-translate-y-[2px] hover:shadow-[0_4px_8px_rgba(0,0,0,0.2)]';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-[100] bg-qc-dusk shadow-[0_2px_8px_rgba(0,0,0,0.1)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-8 py-4 max-md:flex-col max-md:gap-4">
        <div>
          <Link to="/" className="text-[inherit] no-underline">
            <h2 className="m-0 text-[1.5rem] font-semibold text-white">📚 QC Book Trader</h2>
          </Link>
        </div>

        <ul className="m-0 flex list-none gap-8 p-0 max-md:gap-4">
          <li><Link to="/" className={navLink}>Home</Link></li>
          {isAuthenticated && (
            <>
              <li><Link to="/dashboard" className={navLink}>Dashboard</Link></li>
              <li><Link to="/books" className={navLink}>Books</Link></li>
              <li><a href="#exchange" className={navLink}>Exchange</a></li>
            </>
          )}
        </ul>

        <div className="flex items-center">
          {isAuthenticated ? (
            <div className="flex items-center gap-4 text-white">
              <span>Welcome, {user?.displayName}!</span>
              <button
                onClick={handleLogout}
                className={`${btnBase} border-none bg-[rgba(255,255,255,0.2)] text-white hover:bg-[rgba(255,255,255,0.3)]`}
              >
                Logout
              </button>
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
