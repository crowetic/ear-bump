import { BsSoundwave } from 'react-icons/bs';
import { Link } from 'react-router-dom';
import { version } from '../../package.json';

const AppVersion = () => (
  <header className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 bg-black px-3 py-1">
    <Link to="/changelog" aria-label={`Ear-Bump version ${version}. Open changelog`}
      className="inline-flex justify-self-start rounded-full border border-neutral-600 px-2 py-0.5 text-xs font-medium text-neutral-300 transition-colors hover:border-emerald-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400">
      v{version}
    </Link>
    <Link to="/" aria-label="Ear-Bump home"
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1 py-1 text-lg font-bold tracking-tight text-white transition-colors hover:text-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400">
      <BsSoundwave aria-hidden="true" size={24} className="text-emerald-400" />
      Ear-Bump
    </Link>
  </header>
);
export default AppVersion;
