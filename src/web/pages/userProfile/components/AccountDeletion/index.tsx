import { Typography } from "@pw-tech/omni-ui";
import { AccountDeletionProps } from "../../types";

const AccountDeletion = (props: AccountDeletionProps) => {
  const { onDeleteClick } = props;

  return (
    <div className="flex flex-col gap-2 py-4">
      <Typography
        variant="regular"
        weight="semi-bold"
        style={{ color: "#D9D9DA" }}
      >
        Account Deletion
      </Typography>
      <Typography variant="small" weight="medium" style={{ color: "#BFBFBF" }}>
        By deleting your account, you'll no longer be able to access any of your
        content in Pi Lens.
      </Typography>
      <button
        type="button"
        onClick={onDeleteClick}
        className="text-left text-auxillary-red-400 hover:text-auxillary-red-300 transition-colors mt-2"
      >
        <Typography variant="regular" weight="medium">
          Delete my account
        </Typography>
      </button>
    </div>
  );
};

export default AccountDeletion;
