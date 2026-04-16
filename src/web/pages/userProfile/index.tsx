import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader, useToast } from "@pw-tech/omni-ui";
import PageHeader from "@/web/components/PageHeader";
import { useUserProfile } from "./hooks";
import ProfilePicture from "./components/ProfilePicture";
import ProfileDetails from "./components/ProfileDetails";
import ProfileForm from "./components/ProfileForm";
import AccountDeletion from "./components/AccountDeletion";
import { GoalsModal } from "./components/ProfileForm/components";
import { ProfileFormData } from "./types";
import { trackGaEvent } from "@/shared/services/ga-tracking/ga-client";
import { GAEventName } from "@/shared/services/ga-tracking";

const GOAL_OPTIONS = [
  "School / Board Exams",
  "Medical Entrance (NEET)",
  "Engineering Entrance (JEE)",
  "Others",
];

const UserProfile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isEditMode, setIsEditMode] = useState(false);
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const { data: profile, isLoading, updateProfile } = useUserProfile();

  const handleEditClick = () => {
    setIsEditMode(true);
  };

  const handleSave = async (formData: ProfileFormData) => {
    try {
      const { phoneNumber, ...dataToSend } = formData;
      await updateProfile(dataToSend);

      trackGaEvent(GAEventName.PI_LENS_ACCOUNT_ACTION, {
        action: "profile_update",
        ...dataToSend,
      });

      setIsEditMode(false);
      toast({
        message: "Profile updated successfully",
        variant: "success",
        autoHideDuration: 3000,
      });
    } catch (error: any) {
      const errorMessage =
        error?.message || "Failed to update profile. Please try again.";
      toast({
        message: errorMessage,
        variant: "error",
        autoHideDuration: 3000,
      });
    }
  };

  const handleCancel = () => {
    setIsEditMode(false);
  };

  const handleBackClick = () => {
    navigate(-1);
  };

  const handleDeleteClick = () => {
    // TODO: Implement account deletion logic
    console.log("Delete account clicked");
  };

  const handleAddGoalsClick = () => {
    setSelectedGoals(profile?.goals || []);
    setIsGoalsModalOpen(true);
  };

  const handleGoalToggle = (goal: string) => {
    setSelectedGoals((prev) => {
      if (prev.includes(goal)) {
        return prev.filter((g) => g !== goal);
      }
      return [...prev, goal];
    });
  };

  const handleGoalsSave = async (otherGoalsText: string) => {
    try {
      const isOthersSelected = selectedGoals.some(
        (goal) =>
          goal.toLowerCase() === "others" || goal.toLowerCase() === "other",
      );

      const payload: any = {
        board: profile!.board,
        classes: [profile!.class],
        exams: selectedGoals,
      };

      if (isOthersSelected && otherGoalsText.trim()) {
        payload.otherExams = otherGoalsText.trim();
      }

      await updateProfile(payload);

      trackGaEvent(GAEventName.PI_LENS_ACCOUNT_ACTION, {
        action: "goals_update",
        goals: selectedGoals,
        board: profile!.board,
        class: profile!.class,
      });

      setIsGoalsModalOpen(false);
      toast({
        message: "Goals updated successfully",
        variant: "success",
        autoHideDuration: 3000,
      });
    } catch (error: any) {
      const errorMessage =
        error?.message || "Failed to update goals. Please try again.";
      toast({
        message: errorMessage,
        variant: "error",
        autoHideDuration: 3000,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-grey-6 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  // Show default data if API fails - profile will always be available
  if (!profile) {
    return null;
  }

  return (
    <div className="min-h-screen bg-grey-6">
      <PageHeader onBackClick={handleBackClick} />

      <div className="max-w-[1280px] px-4 sm:px-6 lg:px-20 py-6 lg:py-8 mx-auto">
        {/* Mobile layout: centered picture at top */}
        <div className="lg:hidden w-full flex justify-center mb-6">
          <ProfilePicture
            avatarUrl={profile.avatarUrl}
            isEditMode={isEditMode}
          />
        </div>

        {/* Desktop + Mobile: side by side on desktop */}
        <div className="flex flex-col lg:flex-row lg:gap-12 lg:items-start">
          {/* Desktop layout: picture on left */}
          <div className="hidden lg:block lg:flex-shrink-0">
            <ProfilePicture
              avatarUrl={profile.avatarUrl}
              isEditMode={isEditMode}
            />
          </div>

          {/* Details section */}
          <div className="w-full lg:flex-1">
            {isEditMode ? (
              <ProfileForm
                profile={profile}
                onSave={handleSave}
                onCancel={handleCancel}
              />
            ) : (
              <>
                <ProfileDetails
                  profile={profile}
                  onEditClick={handleEditClick}
                  onAddGoalsClick={handleAddGoalsClick}
                />
                {/*========== enable this if account deletion UI is needed =============*/}
                {/*<AccountDeletion onDeleteClick={handleDeleteClick} />*/}
              </>
            )}
          </div>
        </div>
      </div>
      <GoalsModal
        isOpen={isGoalsModalOpen}
        onClose={() => setIsGoalsModalOpen(false)}
        options={GOAL_OPTIONS}
        selectedGoals={selectedGoals}
        onToggle={handleGoalToggle}
        onSave={handleGoalsSave}
      />
    </div>
  );
};

export default UserProfile;
