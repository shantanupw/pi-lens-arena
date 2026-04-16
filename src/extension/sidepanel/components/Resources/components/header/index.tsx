import SidepanelHeader from "@/shared/components/SidepanelHeader";
import { isExtensionSidePanel } from "@/shared/utils/platform.utils";
import { useSidepanelNavigation } from "@/extension/sidepanel/hooks/useSidepanelNavigation";
import { useResourcesContext } from "../../context";
import { ResourcesHeaderType } from "../../constants";

interface HeaderProps {
  onDownloadClick?: () => void;
  onNavigateToSidepanelHome?: () => void | Promise<void>;
}

function Header(props: HeaderProps) {
  const { onDownloadClick, onNavigateToSidepanelHome } = props;
  const { navigateToHome } = useSidepanelNavigation();
  const {
    headerType,
    setHeaderType,
    setShowPdfViewer,
    setShowLectureSlides,
    headerTitle,
  } = useResourcesContext();
  const isHomeHeader = headerType === ResourcesHeaderType.HOME_HEADER;
  const shouldShowHubBack =
    Boolean(onNavigateToSidepanelHome) || isExtensionSidePanel();

  const handleBack = () => {
    setHeaderType(ResourcesHeaderType.HOME_HEADER);
    setShowPdfViewer(false);
    setShowLectureSlides(false);
  };

  if (isHomeHeader) {
    return (
      <SidepanelHeader
        title="Resources"
        className="p-4 bg-[#17171C] sticky top-0 z-10"
        contentClassName="flex-1"
        showBackButton={shouldShowHubBack}
        onBackClick={() =>
          void (onNavigateToSidepanelHome
            ? onNavigateToSidepanelHome()
            : navigateToHome())
        }
      />
    );
  }

  return (
    <SidepanelHeader
      title={headerTitle}
      className="p-4 bg-[#17171C] sticky top-0 z-10"
      contentClassName="flex-1"
      showBackButton
      onBackClick={handleBack}
      showDownloadButton={Boolean(onDownloadClick)}
      onDownloadClick={onDownloadClick}
      titleAlign="center"
    />
  );
}

export default Header;
