import { Link, useLocation } from 'react-router-dom';
import { readBackTarget } from '../utils/navigation';

/** Back link for the book and listing pages. Returns to wherever the user came from, or to Find Books. */
export const BackLink = () => {
  const { state } = useLocation();
  const target = readBackTarget(state) ?? { to: '/listings', label: 'Back to find books' };

  return (
    <Link className="mb-4 inline-block font-semibold text-white" to={target.to}>
      ← {target.label}
    </Link>
  );
};
