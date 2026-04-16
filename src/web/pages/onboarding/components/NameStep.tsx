import { useState } from 'react';
import { useOnboardingContext } from '../context/OnboardingContext';
import { authService } from '@/shared/services/api.service';
import PiLensIcon from "../../../components/assets/icons/pi-lens-icon.svg";
import { Toast } from '@/shared/components/Toast';
import { trackGaEvent } from '@/shared/services/ga-tracking/ga-client';
import { GAEventName } from '@/shared/services/ga-tracking';

export const NameStep = () => {
  const { name, setName, handleNext } = useOnboardingContext();
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isNameValid = (value: string): boolean => {
    const trimmedValue = value.trim();
    return (
      trimmedValue.length >= 3 &&
      trimmedValue.length <= 25
    );
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow letters and spaces, max 25 characters
    const sanitizedValue = value.replace(/[^a-zA-Z\s]/g, '').slice(0, 25);
    setName(sanitizedValue);
  };

  const handleContinue = async () => {
    if (!isNameValid(name) || isUpdating) return;

    try {
      setIsUpdating(true);
      setErrorMessage(null);
      // Update user name in backend
      await authService.updateUserName(name.trim());

      trackGaEvent(GAEventName.PI_LENS_NAME_SUBMIT, {
        name: name.trim()
      });

      // Proceed to next step
      handleNext();
    } catch (error: any) {
      console.error('Failed to update name:', error);
      setErrorMessage(error.message || 'Failed to save name. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0a0a0a] text-white">
      {/* Logo at top-left */}
      <div className="absolute top-8 left-8">
        <div className="flex items-center gap-2">
          <img src={PiLensIcon} alt="Pi Lens" className="w-10 h-10" />
          <span className="text-lg font-semibold">Pi Lens</span>
        </div>
      </div>

      {/* Centered Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {/* Progress Indicator */}
        <div className="flex gap-2 mb-16">
          <div className="w-16 h-1 bg-white rounded"></div>
          <div className="w-16 h-1 bg-neutral-700 rounded"></div>
          <div className="w-16 h-1 bg-neutral-700 rounded"></div>
        </div>

        {/* Progress Text */}
        <p className="text-neutral-400 text-sm mb-2">1 of 3</p>

        {/* Question */}
        <h1 className="text-3xl font-semibold mb-12 text-center">What should we call you?</h1>

        {/* Input */}
        <input
          type="text"
          placeholder="Enter your name"
          value={name}
          onChange={handleNameChange}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && isNameValid(name) && !isUpdating) {
              handleContinue();
            }
          }}
          className="w-full max-w-md bg-transparent border border-neutral-700 rounded-lg px-6 py-4 text-white placeholder:text-neutral-500 outline-none focus:border-neutral-600 transition-colors mb-8"
          autoFocus
        />

      </div>

      {/* Navigation Buttons */}
      <div className="fixed bottom-8 left-0 right-0 flex justify-center gap-4 px-8 max-w-7xl mx-auto">
        {/* <button
          disabled
          className="px-8 py-3 rounded-lg border border-neutral-700 text-neutral-600 cursor-not-allowed"
        >
          Previous
        </button> */}
        <button
          onClick={handleContinue}
          disabled={!isNameValid(name) || isUpdating}
          className="px-8 py-3 rounded-lg bg-white text-black hover:bg-neutral-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white font-medium"
        >
          {isUpdating ? 'Saving...' : 'Continue'}
        </button>
      </div>

      {/* Error Toast */}
      {errorMessage && (
        <Toast
          message={errorMessage}
          type="error"
          onClose={() => setErrorMessage(null)}
        />
      )}
    </div>
  );
};
