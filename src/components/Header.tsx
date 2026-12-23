import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { twMerge } from 'tailwind-merge';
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
      {!username && <div className="mb-4 flex justify-end">
        <Button onClick={() => void askForAccountInformation()} className="px-6 py-2">Authenticate</Button>
      </div>}
      {children}
    </div>
  );
};

export default Header;
