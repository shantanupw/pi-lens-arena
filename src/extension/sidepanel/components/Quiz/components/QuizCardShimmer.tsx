const QuizCardShimmer = () => {
  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#3A3A46] bg-[#1e1e24] p-4 animate-pulse">
      <div className="flex w-full items-start gap-3">
        <div className="size-[72px] shrink-0 rounded-lg bg-[#3A3A46]" />

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="h-4 w-12 rounded bg-[#3A3A46]" />
          <div className="h-5 w-24 rounded bg-[#3A3A46]" />
          <div className="h-4 w-40 rounded bg-[#3A3A46]" />
        </div>
      </div>

      <div className="flex w-full gap-2">
        <div className="h-9 flex-1 rounded-md bg-[#3A3A46]" />
      </div>
    </div>
  );
};

const QuizListShimmer = () => {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-6 w-48 rounded bg-[#3A3A46] animate-pulse" />
      <QuizCardShimmer />
    </div>
  );
};

export { QuizCardShimmer, QuizListShimmer };
