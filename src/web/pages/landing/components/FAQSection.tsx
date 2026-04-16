import faq from "@icons/faq.svg";
interface FAQItemProps {
  question: string;
  answer: string;
}

const FAQItem = ({ question, answer }: FAQItemProps) => {
  return (
    <div className="content-stretch flex flex-col items-start overflow-clip relative rounded-[12px] shrink-0 w-full">
      <div className="content-stretch flex flex-col gap-4 items-start relative shrink-0 w-full whitespace-pre-wrap">
        <p className="font-['Reddit_Sans:Bold',sans-serif] font-bold leading-[24px] relative shrink-0 text-[16px] text-white w-full">
          {question}
        </p>
        <p className="font-['Reddit_Sans:Regular',sans-serif] font-normal leading-[20px] relative shrink-0 text-[#c1c6ce] text-[14px] w-full">
          {answer}
        </p>
      </div>
    </div>
  );
};

const FAQSection = () => {
  const faqs = [
    {
      question: "Does Pi Lens work on every YouTube video?",
      answer:
        "Yes! Pi Lens works on ALL YouTube videos. Whether it's a lecture from a Coaching Institute, a Teacher's explanation, or any educational content. Pi Lens checks the context and provides relevant resources.",
    },
    {
      question: "Do I need YouTube Premium to use Pi Lens?",
      answer:
        "No, YouTube Premium is not required. Pi Lens works seamlessly with the free version of YouTube. Simply download Pi Lens app from Google Play Store or Install the extension on the Web to get started.",
    },
    {
      question: "Is Pi Lens free to use?",
      answer: "Yes! It is completely free to use.",
    },
    {
      question: "How does Pi Lens generate relevant content?",
      answer:
        "Pi Lens uses inputs from Top Teachers of PhysicsWallah and AI to provide the best learning materials for you.",
    },
  ];

  return (
    <div className="flex flex-col items-center px-4 pb-4 pt-10 sm:px-0 sm:py-20 w-full">
      <div className="flex flex-col gap-8 sm:gap-16 items-center justify-center w-full max-w-[1280px]">
        {/* Header Section with Icon */}
        <div className="flex flex-col gap-2 sm:gap-10 items-center w-full">
          {/* FAQ Icon */}
          <div className="relative rounded-[30px] shrink-0 size-[96px]">
            <div className="absolute left-1/2 overflow-clip size-[56px] top-1/2 translate-x-[-50%] translate-y-[-50%]">
              <div className="absolute inset-[6.05%_0]">
                <img
                  alt="FAQ Icon"
                  src={faq}
                  className="block max-w-none size-full"
                />
              </div>
            </div>
          </div>

          {/* FAQ Heading */}
          <div className="flex flex-col items-center justify-center w-full">
            <h2 className="font-['Reddit_Sans:Bold',sans-serif] font-bold leading-[32px] sm:leading-[40px] md:leading-[48px] relative shrink-0 text-[24px] sm:text-3xl md:text-[32px] text-center text-white w-full whitespace-pre-wrap">
              FAQs
            </h2>
          </div>
        </div>

        {/* FAQ Items */}
        <div className="flex flex-col gap-8 items-start w-full max-w-[792px]">
          {faqs.map((faq, index) => (
            <FAQItem key={index} question={faq.question} answer={faq.answer} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FAQSection;
