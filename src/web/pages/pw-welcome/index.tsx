import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Typography } from '@pw-tech/omni-ui';
import AppHeader from '@/web/components/AppHeader';
import { ASSETS } from '@/shared/constants/constants';
import { useAuthStore } from '@/web/stores/authStore';

/**
 * Welcome screen state passed from login via sessionStorage
 */
interface WelcomeScreenState {
  hasOnboardingData: boolean;
  intendedPath: string | null;
}

/**
 * PWUserWelcome Component
 * 
 * Displays a welcome screen for users with firstName.
 * Shows for 3 seconds before redirecting based on onboarding status:
 * - If hasOnboardingData: redirect to intendedPath or home (/)
 * - If !hasOnboardingData: redirect to onboarding step 2
 */
const PWUserWelcome = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const hydrateFromStorage = useAuthStore((s) => s.hydrateFromStorage);
  const [isLoading, setIsLoading] = useState(true);

  // Get state from sessionStorage (set by LoginContext)
  const getWelcomeState = (): WelcomeScreenState => {
    try {
      const stored = sessionStorage.getItem('welcomeScreenState');
      if (stored) {
        const state = JSON.parse(stored);
        // Clear after reading to prevent stale data on refresh
        sessionStorage.removeItem('welcomeScreenState');
        return state;
      }
    } catch (error) {
      console.error('Error reading welcome screen state:', error);
    }
    return { hasOnboardingData: false, intendedPath: null };
  };

  const [welcomeState] = useState<WelcomeScreenState>(getWelcomeState);
  const { hasOnboardingData, intendedPath } = welcomeState;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const loadUserAndRedirect = async () => {
      try {
        await hydrateFromStorage();
        if (!useAuthStore.getState().loggedIn) {
          console.log('⚠️ User not logged in, redirecting to landing page');
          navigate('/');
          return;
        }

        setIsLoading(false);

        let redirectTo = '/onboarding';
        if (hasOnboardingData) {
          redirectTo = intendedPath || '/';
          console.log('✅ User has onboarding data, will redirect to:', redirectTo);
        } else {
          console.log('⏳ User needs onboarding, will redirect to: /onboarding');
        }

        timer = setTimeout(() => {
          console.log('🚀 Redirecting to:', redirectTo);
          navigate(redirectTo);
        }, 3000);
      } catch (error) {
        console.error('Error loading user data:', error);
        navigate('/onboarding');
      }
    };

    void loadUserAndRedirect();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [navigate, hasOnboardingData, intendedPath, hydrateFromStorage]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#101014] flex flex-col">
        <AppHeader hideRightSection />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-white">Loading...</div>
        </div>
      </div>
    );
  }

  const getUserAvatar = () => {
    if (user?.imageId) {
      return user.imageId.baseUrl + user.imageId.key;
    }
    return ASSETS.DEFAULT_AVATAR;
  };

  const getUserName = () => {
    // Try firstName or name first
    if (user?.firstName?.trim()) {
      return user.firstName;
    }
    if (user?.name?.trim()) {
      return user.name;
    }
    // If username exists and is NOT a phone number (digits only), use it
    if (user?.username) {
      const isPhoneNumber = /^\+?\d{10,}$/.test(user.username.replace(/[\s-]/g, ''));
      if (!isPhoneNumber) {
        return user.username;
      }
    }
    // Default fallback
    return 'User';
  };

  return (
    <div className="min-h-screen bg-[#101014] flex flex-col">
      {/* Header */}
      <AppHeader hideRightSection />

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {/* User Avatar */}
        <div className="mb-6">
          <div className="w-[100px] h-[100px] rounded-full overflow-hidden flex items-center justify-center bg-white">
            {user?.imageId ? (
              <img
                src={user.imageId.baseUrl + user.imageId.key}
                alt={getUserName()}
                className="w-full h-full object-cover"
              />
            ) : (
              <ASSETS.DEFAULT_AVATAR size={100} />
            )}
          </div>
        </div>

        {/* Welcome Message */}
        <div className="text-center max-w-md">
          <Typography
            variant="heading3"
            weight="bold"
            style={{ color: '#FFFFFF', marginBottom: '16px' }}
          >
            Welcome back, {getUserName()}
          </Typography>
          <Typography
            variant="regular"
            weight="medium"
            style={{ color: '#9CA3AF' }}
          >
            You are just a few steps away to start using Pi Lens
          </Typography>
        </div>
      </div>
    </div>
  );
};

export default PWUserWelcome;
