import React, { useEffect, useState } from 'react';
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
 * Triggers Chrome's native browser-level account chooser (centered card on desktop,
 * bottom-sheet on Android Chrome/Edge/Brave) instead of opening a legacy popup tab.
 */
export const GoogleButton: React.FC<GoogleButtonProps> = ({
  size = 'large',
  fullWidth = false,
  onSuccess,
  onError,
  className = '',
}) => {
  const { clientId, handleCredential } = useAuth();
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  if (!clientId) {
    return (
      <div
        className={`rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-400 leading-relaxed text-center ${className}`}
      >
        Google sign-in isn't configured yet. Add your <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code>{' '}
        to <code className="font-mono">.env.local</code>.
      </div>
    );
  }

  const isSmall = size === 'small';

  return (
    <div
      className={`flex justify-center items-center ${fullWidth ? 'w-full' : ''} ${className}`}
      style={{ colorScheme: 'light' }}
    >
      <div className="rounded-full overflow-hidden inline-flex items-center justify-center">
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
          theme={isDark ? 'filled_black' : 'outline'}
          size={isSmall ? 'medium' : 'large'}
          shape="pill"
          text={isSmall ? 'signin_with' : 'continue_with'}
          logo_alignment="left"
        />
      </div>
    </div>
  );
};
