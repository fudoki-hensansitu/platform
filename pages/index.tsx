import './index.css';
import { AuthModal } from '@/components/auth-modal';
import { Home } from '@/components/home';
import { Onboarding } from '@/components/onboarding/onboarding';
import type { Props } from './index.server';

export default function HomePage({ viewer, onboarding, loginFailed }: Props) {
  return (
    <>
      <Home viewer={viewer} />
      {!viewer && (onboarding ? <Onboarding /> : <AuthModal initial="sign-in" failed={loginFailed} />)}
    </>
  );
}
