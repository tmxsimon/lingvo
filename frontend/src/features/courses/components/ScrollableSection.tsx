type ScrollableSectionProps = {
  answers: string[][];
  extraWords: string[];
};

const ScrollableSection = ({ answers, extraWords }: ScrollableSectionProps) => {
  return (
    <div className="p-base-sm rounded-base border-brand-neutral-200 bg-brand-neutral-100 h-82 w-full scroll-auto border">
      {answers.map((answer, index) => (
        <div key={index} className="mb-2 flex flex-wrap gap-2">
          {answer.map((word, wordIndex) => (
            <span
              key={wordIndex}
              className="px-base-sm py-base-xs rounded-base bg-brand-neutral-200 text-brand-neutral-800"
            >
              {word}
            </span>
          ))}
        </div>
      ))}
      {extraWords.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {extraWords.map((word, index) => (
            <span
              key={index}
              className="px-base-sm py-base-xs rounded-base bg-brand-neutral-200 text-brand-neutral-800"
            >
              {word}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ScrollableSection;
