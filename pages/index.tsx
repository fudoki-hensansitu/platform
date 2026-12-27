import './index.css';
import { Home } from '@/components/home';
import { LoginModal } from '@/components/login-modal';
import { Onboarding } from '@/components/onboarding/onboarding';
import type { Props } from './index.server';

export default function HomePage({ viewer, onboarding, loginFailed }: Props) {
  return (
    <>
      <Home viewer={viewer} />
      {!viewer && (onboarding ? <Onboarding /> : <LoginModal failed={loginFailed} />)}
    </>
  );
}
