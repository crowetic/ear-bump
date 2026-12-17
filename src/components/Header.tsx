import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { HiHome } from 'react-icons/hi';
import { BiSearch } from 'react-icons/bi';
import Button from './Button';
import { RootState } from '../state/store';
import { addUser } from '../state/features/authSlice';

interface HeaderProps {
  children: React.ReactNode;
  className?: string;
}

const Header = ({ children, className }: HeaderProps) => {
  const username = useSelector((state: RootState) => state.auth.user?.name);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const askForAccountInformation = useCallback(async () => {
    try {
      const account = await qortalRequest({ action: 'GET_USER_ACCOUNT' });
      const response = await fetch('/names/address/' + account.address);
      const names = await response.json();
      dispatch(addUser({ ...account, name: names?.[0]?.name || '' }));
    } catch (error) {
      console.error(error);
    }
  }, [dispatch]);

  return (
    <div className={twMerge('h-fit bg-gradient-to-b from-emerald-900/70 to-neutral-900 p-6', className)}>
      <div className="mb-4 flex w-full items-center justify-between gap-3">
        <div className="flex items-center gap-2 md:hidden">
          <button type="button" aria-label="Home" onClick={() => navigate('/')} className="rounded-full bg-neutral-800/60 p-2 text-neutral-300 transition-colors hover:bg-neutral-700 hover:text-white"><HiHome size={20} /></button>
          <button type="button" aria-label="Search" onClick={() => navigate('/search')} className="rounded-full bg-neutral-800/60 p-2 text-neutral-300 transition-colors hover:bg-neutral-700 hover:text-white"><BiSearch size={20} /></button>
        </div>
        <div className="ml-auto">
          {!username && <Button onClick={() => void askForAccountInformation()} className="px-6 py-2">Authenticate</Button>}
        </div>
      </div>
      {children}
    </div>
  );
};

export default Header;
