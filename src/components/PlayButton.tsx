import { FaPlay } from 'react-icons/fa';

// Decorative overlay: the containing card owns the accessible playback action.
const PlayButton = () => (
  <span aria-hidden="true" className="pointer-events-none flex h-11 w-11 translate-y-3 items-center justify-center rounded-full bg-emerald-500 text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:bg-emerald-400 group-active:bg-emerald-600">
    <FaPlay size={18} className="ml-0.5" />
  </span>
);

export default PlayButton;
