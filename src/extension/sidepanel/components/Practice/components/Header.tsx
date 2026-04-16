import Back from "@/extension/sidepanel/assets/Back";

interface HeaderProps {
  onBack: () => void;
}

const Header = ({ onBack }: HeaderProps) => (
  <div className="p-4 flex items-center justify-between">
    <div className="cursor-pointer p-2 w-fit" onClick={onBack}>
      <Back />
    </div>
  </div>
);

export default Header;
