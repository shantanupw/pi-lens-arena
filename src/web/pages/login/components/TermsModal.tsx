import { useLoginContext } from '../context/LoginContext';

const BackIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const TermsModal = () => {
  const { showTermsModal, setShowTermsModal, termsData, isLoadingTerms } = useLoginContext();

  return (
    <div 
      className={`fixed inset-0 bg-[#1a1a1a] transition-all duration-500 ease-in-out z-50 ${
        showTermsModal ? 'translate-y-0 pointer-events-auto' : 'translate-y-full pointer-events-none'
      }`}
    >
      {showTermsModal && (
        <div className="h-full flex flex-col">
          {/* Header with Back Button */}
          <div className="flex items-center gap-4 p-6 border-b border-neutral-800">
            <button
              onClick={() => setShowTermsModal(false)}
              className="bg-transparent border-none text-white cursor-pointer p-0 hover:opacity-70 flex items-center justify-center"
              aria-label="Go back"
            >
              <BackIcon />
            </button>
            <h2 className="text-white text-xl font-semibold m-0">
              {termsData?.title || 'Terms And Conditions'}
            </h2>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {isLoadingTerms ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-neutral-400">Loading...</div>
              </div>
            ) : termsData?.content ? (
              <div 
                className="text-neutral-300 text-sm leading-relaxed prose prose-invert max-w-none
                  prose-headings:text-white prose-headings:font-semibold prose-headings:mt-6 prose-headings:mb-3
                  prose-p:m-0 prose-p:mb-4 prose-a:text-white prose-a:underline"
                dangerouslySetInnerHTML={{ __html: termsData.content }}
              />
            ) : (
              <div className="text-neutral-400 text-center">
                <p>Failed to load terms and conditions. Please try again later.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
