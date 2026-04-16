import { ProfilePictureProps } from "../../types";
import { ASSETS } from "@/shared/constants/constants";

const ProfilePicture = (props: ProfilePictureProps) => {
  const { avatarUrl } = props;

  return (
    <div className="flex justify-center items-center">
      <div className="relative w-32 sm:w-40 lg:w-[176px] h-32 sm:h-40 lg:h-[176px] rounded-full border-2 lg:border-[4.428px] border-white overflow-hidden flex items-center justify-center">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Profile"
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <>
            <ASSETS.DEFAULT_AVATAR size={128} className="block sm:hidden" />
            <ASSETS.DEFAULT_AVATAR
              size={160}
              className="hidden sm:block lg:hidden"
            />
            <ASSETS.DEFAULT_AVATAR size={176} className="hidden lg:block" />
          </>
        )}
      </div>
    </div>
  );
};

export default ProfilePicture;
