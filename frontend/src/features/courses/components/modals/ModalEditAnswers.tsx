import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import Button from "../../../../components/Button";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalPageIcon from "../../../../components/ModalPageIcon";
import ModalTitle from "../../../../components/ModalTitle";
import CourseEditorEntry from "../CourseEditorEntry";
import useModalEditAnswers from "../../hooks/useModalEditAnswers";
import type { AnswerToken } from "../../types";

type ModalEditAnswersProps = {
  answers: AnswerToken[][];
  reversedAnswers: AnswerToken[][];
  isOpen: boolean;
  initialPageIndex?: number;
  isPending?: boolean;
  closeModal: () => void;
  onSave: (answers: AnswerToken[][], reversedAnswers: AnswerToken[][]) => void;
};

const ModalEditAnswers = ({
  answers: initialAnswers,
  reversedAnswers: initialReversedAnswers,
  isOpen,
  initialPageIndex = 0,
  isPending = false,
  closeModal,
  onSave,
}: ModalEditAnswersProps) => {
  const { t } = useTranslation();
  const {
    answers,
    reversedAnswers,
    answerTexts,
    reversedAnswerTexts,
    updateAnswer,
    addAnswer,
    removeAnswer,
  } = useModalEditAnswers(initialAnswers, initialReversedAnswers, isOpen);

  const canUsePrimaryAnswerWords = (answerSet: AnswerToken[][]) => {
    const primaryAnswer = answerSet[0] ?? [];
    const availableWordCounts = new Map<string, number>();
    primaryAnswer.forEach(({ text }) => {
      const normalizedWord = text.toLowerCase();
      availableWordCounts.set(
        normalizedWord,
        (availableWordCounts.get(normalizedWord) ?? 0) + 1,
      );
    });

    return answerSet.every((answer, answerIndex) => {
      if (answerIndex === 0) return true;
      const remainingCounts = new Map(availableWordCounts);
      return answer.every(({ text }) => {
        const normalizedWord = text.toLowerCase();
        const remainingCount = remainingCounts.get(normalizedWord) ?? 0;
        if (remainingCount === 0) return false;
        remainingCounts.set(normalizedWord, remainingCount - 1);
        return true;
      });
    });
  };

  const saveAnswers = () => {
    if (
      !canUsePrimaryAnswerWords(answers) ||
      !canUsePrimaryAnswerWords(reversedAnswers)
    ) {
      toast.error(t("courses.alternativeAnswerWordError"));
      return;
    }
    onSave(answers, reversedAnswers);
  };

  const makePage = (reversed: boolean) => {
    const pageAnswers = reversed ? reversedAnswers : answers;

    return (
      <ModalPage
        title={reversed ? t("courses.reversedAnswers") : t("courses.answers")}
        content={[
          <div
            key="answer-editor"
            className="gap-base flex h-96 min-h-0 flex-col"
          >
            <ModalTitle text={t("courses.answers")} />
            <div className="gap-base-sm flex min-h-0 flex-1 flex-col overflow-y-auto">
              {pageAnswers.map((_, answerIndex) => (
                <CourseEditorEntry
                  key={answerIndex}
                  value={
                    reversed
                      ? (reversedAnswerTexts[answerIndex] ?? "")
                      : (answerTexts[answerIndex] ?? "")
                  }
                  placeholder={t("courses.sentencePlaceholder")}
                  removeLabel={t("courses.removeAnswer")}
                  onChange={(value) =>
                    updateAnswer(reversed, answerIndex, value)
                  }
                  onRemove={() => removeAnswer(reversed, answerIndex)}
                />
              ))}
            </div>
            <Button
              text={t("courses.addAlternative")}
              style="secondary"
              className="shrink-0"
              onClick={() => addAnswer(reversed)}
            />
          </div>,
        ]}
        buttons={[
          <Button
            key="save-answers"
            text={t("save")}
            size="large"
            autoWidth
            disabled={isPending || !answers.some((answer) => answer.length > 0)}
            onClick={saveAnswers}
          />,
        ]}
      />
    );
  };

  return (
    <Modal
      pages={[makePage(false), makePage(true)]}
      open={isOpen}
      initialPageIndex={initialPageIndex}
      closeModal={closeModal}
      pagesIcons={[
        <ModalPageIcon key="answers" name="arrowDownUp" />,
        <ModalPageIcon key="reversed-answers" name="arrowUpDown" />,
      ]}
    />
  );
};

export default ModalEditAnswers;
