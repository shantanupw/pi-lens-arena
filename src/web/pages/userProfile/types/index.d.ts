// Onboarding API response from pi-lens-service/on-boarding
export interface OnboardingData {
  _id: string;
  status: string;
  userId: string;
  board: string;
  boardViewValue?: string;
  classes: string[];
  classesViewValue?: string[];
  exams: string[]; // Backend calls them exams
  examsViewValue?: string[];
  otherExams?: string; // Custom text for "Others" goal
}

export interface OnboardingApiResponse {
  success: boolean;
  statusCode: number;
  data: OnboardingData;
}

// Onboarding config response from pi-lens-service/on-boarding/config
export interface OnboardingConfigOption {
  value: string;
  displayName: string;
  [key: string]: any;
}

export interface OnboardingConfigData {
  classes: OnboardingConfigOption[];
  exams: OnboardingConfigOption[];
  board: OnboardingConfigOption[];
}

export interface OnboardingConfigResponse {
  success: boolean;
  statusCode: number;
  data: OnboardingConfigData;
}

export interface UserProfile {
  name: string;
  phoneNumber: string;
  class: string;
  classViewValue?: string;
  board: string;
  boardViewValue?: string;
  goals: string[]; // UI calls them goals (same as exams from API)
  goalsViewValue?: string[];
  avatarUrl?: string;
  otherExams?: string; // Custom text for "Others" goal
}

export interface ProfileFormData {
  phoneNumber?: string;
  board: string;
  classes: string[];
  exams: string[]; // Backend expects exams
  otherExams?: string; // Optional text for "Others" goal
}

export interface UserProfileProps {
  className?: string;
}

export interface ProfilePictureProps {
  avatarUrl?: string;
  onEditClick?: () => void;
  isEditMode?: boolean;
}

export interface ProfileDetailsProps {
  profile: UserProfile;
  onEditClick: () => void;
  onAddGoalsClick: () => void;
}

export interface ProfileFormProps {
  profile: UserProfile;
  onSave: (data: ProfileFormData) => void;
  onCancel: () => void;
}

export interface AccountDeletionProps {
  onDeleteClick: () => void;
}

