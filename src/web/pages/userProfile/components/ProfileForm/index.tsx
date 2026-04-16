import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Typography } from "@pw-tech/omni-ui";
import { ProfileFormProps, ProfileFormData } from "../../types";
import { getOnboardingConfig } from "../../services";
import { getUser } from "@/shared/utils/storage.utils";
import {
  ProfileField,
  PhoneNumberField,
  SelectField,
  GoalsField,
  GoalsModal,
  FormActions,
} from "./components";

const ProfileForm = (props: ProfileFormProps) => {
  const { profile, onSave, onCancel } = props;
  const [localUser, setLocalUser] = useState<any>(null);
  const [formData, setFormData] = useState<ProfileFormData>({
    phoneNumber: profile.phoneNumber,
    board: profile.board,
    classes: [profile.class],
    exams: profile.goals, // goals from UI = exams for API
    otherExams: profile.otherExams,
  });
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [selectedGoals, setSelectedGoals] = useState<string[]>(
    profile.goals || []
  );
  const [selectedClasses, setSelectedClasses] = useState<string[]>([profile.class]);

  // Fetch user from localStorage for country code
  useEffect(() => {
    const fetchLocalUser = async () => {
      const user = await getUser();
      setLocalUser(user);
    };
    fetchLocalUser();
  }, []);

  // Fetch onboarding config
  const { data: configResponse } = useQuery<any>({
    queryKey: ["onboardingConfig"],
    queryFn: getOnboardingConfig,
    staleTime: 1000 * 60 * 5,
  });

  const configData = configResponse?.data?.data || configResponse?.data;

  const handleChange = (
    field: keyof ProfileFormData,
    value: string | string[]
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = () => {
    onSave(formData);
  };

  const handleClassSelect = (selectedClass: string) => {
    const isMultiSelect = configData?.classes?.isMultiSelect;
    if (isMultiSelect) {
      // Toggle selection for multi-select
      setSelectedClasses((prev) => {
        if (prev.includes(selectedClass)) {
          return prev.filter((c) => c !== selectedClass);
        }
        return [...prev, selectedClass];
      });
    } else {
      // Single select
      setSelectedClasses([selectedClass]);
    }
  };

  const handleBoardSelect = (selectedBoard: string) => {
    handleChange("board", selectedBoard);
  };

  // Update formData when selectedClasses changes
  useEffect(() => {
    handleChange("classes", selectedClasses);
  }, [selectedClasses]);

  const handleGoalToggle = (goal: string) => {
    setSelectedGoals((prev) => {
      if (prev.includes(goal)) {
        return prev.filter((g) => g !== goal);
      }
      return [...prev, goal];
    });
  };

  const handleGoalsSave = (otherGoalsText: string) => {
    handleChange("exams", selectedGoals);
    
    // Store otherExams in formData if Others is selected and text is provided
    const isOthersSelected = selectedGoals.some(goal => 
      goal.toLowerCase() === 'others' || goal.toLowerCase() === 'other'
    );
    if (isOthersSelected && otherGoalsText.trim()) {
      setFormData(prev => ({
        ...prev,
        otherExams: otherGoalsText.trim()
      }));
    } else {
      // Remove otherExams if Others is not selected
      setFormData(prev => {
        const { otherExams, ...rest } = prev;
        return rest;
      });
    }
    
    setIsGoalsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-6 flex-1">
      <Typography variant="heading3" weight="bold" style={{ color: "#D9D9DA" }}>
        Edit Profile
      </Typography>

      <div className="bg-grey-10 rounded-xl">
        <div className="p-6 flex flex-col gap-4">
          <ProfileField
            label="Name"
            value={profile.name}
            placeholder="Enter name"
            readOnly
          />

          <PhoneNumberField
            value={formData.phoneNumber || ""}
            countryCode={localUser?.countryCode || "+91"}
            countryGroup={localUser?.countryGroup || "IN"}
            placeholder="Enter phone number"
            readOnly
          />

          <SelectField
            label="Class"
            value={formData.classes[0] || ""}
            placeholder="Select class"
            onChange={handleClassSelect}
            options={configData?.classes?.options || []}
            isMultiSelect={configData?.classes?.isMultiSelect}
            selectedValues={selectedClasses}
          />

          <SelectField
            label="Board/State Board"
            value={formData.board}
            placeholder="Select board"
            onChange={handleBoardSelect}
            options={configData?.board?.options || []}
            isMultiSelect={configData?.board?.isMultiSelect}
          />

          <GoalsField
            onClick={() => setIsGoalsModalOpen(true)}
            selectedGoals={selectedGoals}
            options={configData?.exams?.options || []}
          />
        </div>

        <FormActions onCancel={onCancel} onSave={handleSubmit} />
      </div>

      <GoalsModal
        isOpen={isGoalsModalOpen}
        onClose={() => setIsGoalsModalOpen(false)}
        options={configData?.exams?.options || []}
        selectedGoals={selectedGoals}
        onToggle={handleGoalToggle}
        onSave={handleGoalsSave}
        isMultiSelect={configData?.exams?.isMultiSelect}
        initialOtherGoalsText={formData.otherExams || ""}
      />
    </div>
  );
};

export default ProfileForm;
