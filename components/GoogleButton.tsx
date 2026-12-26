import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../services/auth';

interface GoogleButtonProps {
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  onSuccess?: () => void;
  onError?: () => void;
  className?: string;
}

/**
 * Official Google Identity Services button with FedCM enabled.
 * Keeps a consistent filled_black pill theme across light/dark modes so toggling
 * appearance never re-renders the Google iframe or shifts the button's font.
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({
  size = 'large',
  fullWidth = false,
  onSuccess,
  onError,
  className = '',
}) => {
  const { clientId, handleCredential } = useAuth();

  if (!clientId) {
    return (
      <div
        className={`rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400 leading-relaxed text-center ${className}`}
      >
        {import.meta.env.DEV ? (
          <>
            Google sign-in isn&apos;t configured yet. Add your{' '}
            <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> to{' '}
            <code className="font-mono">.env.local</code>.
          </>
        ) : (
          'Google sign-in is temporarily unavailable.'
        )}
      </div>
    );
  }

  const isSmall = size === 'small';

  return (
    <div
      className={`flex justify-center items-center ${fullWidth ? 'w-full' : ''} ${className}`}
      style={{ colorScheme: 'light' }}
    >
      <div
        className={`rounded-full overflow-hidden inline-flex items-center justify-center bg-[#131314] ring-1 ring-stone-300/70 dark:ring-stone-700/70 ${
          isSmall ? 'min-h-[32px]' : 'min-h-[40px]'
        }`}
      >
        <GoogleLogin
          onSuccess={(credentialResponse) => {
            if (credentialResponse.credential) {
              handleCredential(credentialResponse.credential);
              onSuccess?.();
            } else {
              onError?.();
            }
          }}
          onError={() => {
            onError?.();
          }}
          use_fedcm_for_button={true}
          use_fedcm_for_prompt={true}
          theme="filled_black"
          size={isSmall ? 'medium' : 'large'}
          shape="pill"
          text={isSmall ? 'signin_with' : 'continue_with'}
          logo_alignment="left"
        />
      </div>
    </div>
  );
};
