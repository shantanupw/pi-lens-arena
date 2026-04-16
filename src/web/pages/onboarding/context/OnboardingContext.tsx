import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { authService } from "@/shared/services/api.service";
import type { OnboardingConfig } from "@/shared/types/auth.types";
import {
  getIntendedPath,
  clearIntendedPath,
} from "@/shared/utils/storage.utils";
import { getNavigationHandler } from "@/shared/utils/platform.utils";

interface OnboardingContextType {
  // Step management
  currentStep: number;
  setCurrentStep: (step: number) => void;
  skipNameStep: boolean;

  // User data
  name: string;
  setName: (value: string) => void;
  selectedClass: string;
  setSelectedClass: (value: string) => void;
  selectedGoals: string[];
  setSelectedGoals: (value: string[]) => void;
  selectedBoard: string;
  setSelectedBoard: (value: string) => void;

  // Config data
  config: OnboardingConfig | null;
  isLoadingConfig: boolean;

  // Actions
  handleNext: () => void;
  handlePrevious: () => void;
  handleComplete: (otherGoalsText?: string) => Promise<void>;
  isCompleting: boolean;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(
  undefined
);

export const useOnboardingContext = () => {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error(
      "useOnboardingContext must be used within OnboardingProvider"
    );
  }
  return context;
};

interface OnboardingProviderProps {
  children: ReactNode;
  skipNameStep?: boolean;
  initialName?: string;
}

export const OnboardingProvider = ({
  children,
  skipNameStep = false,
  initialName = "",
}: OnboardingProviderProps) => {
  // Step management - start at step 2 if skipping name
  const [currentStep, setCurrentStep] = useState(skipNameStep ? 2 : 1);

  // User data - pre-fill name if provided
  const [name, setName] = useState(initialName);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [selectedBoard, setSelectedBoard] = useState("");
  const [isCompleting, setIsCompleting] = useState(false);

  // Config data
  const [config, setConfig] = useState<OnboardingConfig | null>(null);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);

  // Fetch config on mount
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setIsLoadingConfig(true);
        const configData = await authService.getOnboardingConfig();
        setConfig(configData);
      } catch (error) {
        console.error("Failed to fetch onboarding config:", error);
      } finally {
        setIsLoadingConfig(false);
      }
    };

    fetchConfig();
  }, []);

  const handleNext = () => {
    if (currentStep === 1 && !name.trim()) {
      alert("Please enter your name");
      return;
    }
    if (currentStep === 2 && !selectedClass) {
      alert("Please select your class");
      return;
    }
    if (currentStep < 3) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    // Don't go back past step 2 if name step is skipped
    const minStep = skipNameStep ? 2 : 1;
    if (currentStep > minStep) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = async (otherGoalsText?: string) => {
    if (selectedGoals.length === 0) {
      alert("Please select at least one goal");
      return;
    }

    // Parse classes array
    const classesArray = selectedClass
      ? selectedClass.split(",").filter(Boolean)
      : [];

    if (classesArray.length === 0) {
      alert("Please select at least one class");
      return;
    }

    setIsCompleting(true);
    try {
      // Parse boards as arrays (stored as comma-separated strings)
      const boardsArray = selectedBoard
        ? selectedBoard.split(",").filter(Boolean)
        : [];

      // Prepare payload
      const payload: any = {
        classes: classesArray,
        exams: selectedGoals,
        board: boardsArray.length === 1 ? boardsArray[0] : undefined, // API expects single board string or undefined
      };

      // Add otherExams if Others is selected and text is provided
      if (otherGoalsText && otherGoalsText.trim()) {
        payload.otherExams = otherGoalsText.trim();
      }

      // Call API to save onboarding data
      await authService.saveOnboarding(payload);

      // Check for intended path (e.g., user clicked resources before onboarding)
      const intendedPath = await getIntendedPath();
      console.log("🎯 Onboarding complete, checking intended path:", {
        intendedPath,
      });

      // Get navigation handler (handles hash routing for sidepanel)
      const navigation = getNavigationHandler();

      if (intendedPath) {
        // Redirect to intended path and clear it
        console.log("✅ Redirecting to intended path:", intendedPath);
        await clearIntendedPath();
        navigation.navigate(intendedPath);
      } else {
        // Redirect to dashboard/home
        console.log("🏠 Redirecting to home");
        navigation.navigate("/");
      }
    } catch (error: any) {
      console.error("❌ Error completing onboarding:", error);
      alert(error.message || "Failed to save profile. Please try again.");
    } finally {
      setIsCompleting(false);
    }
  };

  const value: OnboardingContextType = {
    currentStep,
    setCurrentStep,
    skipNameStep,
    name,
    setName,
    selectedClass,
    setSelectedClass,
    selectedGoals,
    setSelectedGoals,
    selectedBoard,
    setSelectedBoard,
    config,
    isLoadingConfig,
    handleNext,
    handlePrevious,
    handleComplete,
    isCompleting,
  };

  return (
    <OnboardingContext.Provider value={value}>
      {children}
    </OnboardingContext.Provider>
  );
};
