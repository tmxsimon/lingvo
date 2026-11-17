import { useTranslation } from "react-i18next";
import Button from "../../../../components/Button";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalPageIcon from "../../../../components/ModalPageIcon";
import ModalTitle from "../../../../components/ModalTitle";
import CourseEditorEntry from "../CourseEditorEntry";
import useModalEditExtraWords from "../../hooks/useModalEditExtraWords";

type ModalEditExtraWordsProps = {
  words: string[];
  reversedWords: string[];
  isOpen: boolean;
  initialPageIndex?: number;
  isPending?: boolean;
  closeModal: () => void;
  onSave: (words: string[], reversedWords: string[]) => void;
};

const ModalEditExtraWords = ({
  words: initialWords,
  reversedWords: initialReversedWords,
  isOpen,
  initialPageIndex = 0,
  isPending = false,
  closeModal,
  onSave,
}: ModalEditExtraWordsProps) => {
  const { t } = useTranslation();
  const { words, reversedWords, addWord, updateWord, removeWord, getWords } =
    useModalEditExtraWords(initialWords, initialReversedWords, isOpen);

  const save = () => onSave(getWords(false), getWords(true));
  const makePage = (reversed: boolean) => {
    const pageWords = reversed ? reversedWords : words;

    return (
      <ModalPage
        title={t("courses.extraWords")}
        content={[
          <div
            key="extra-words"
            className="gap-base flex h-96 min-h-0 flex-col"
          >
            <ModalTitle text={t("courses.extraWords")} />
            <div className="gap-base-sm flex min-h-0 flex-1 flex-col overflow-y-auto">
              {pageWords.map((word, index) => (
                <CourseEditorEntry
                  key={index}
                  value={word}
                  placeholder={t("courses.extraWords")}
                  removeLabel={t("courses.removeExtraWord")}
                  onChange={(value) => updateWord(reversed, index, value)}
                  onRemove={() => removeWord(reversed, index)}
                />
              ))}
            </div>
            <Button
              text={t("courses.addExtraWord")}
              style="secondary"
              className="shrink-0"
              onClick={() => addWord(reversed)}
            />
          </div>,
        ]}
        buttons={[
          <Button
            key="save-extra-words"
            text={t("save")}
            size="large"
            autoWidth
            disabled={isPending}
            onClick={save}
          />,
        ]}
        onPressEnter={save}
      />
    );
  };

  return (
    <Modal
      pages={[makePage(false), makePage(true)]}
      pagesIcons={[
        <ModalPageIcon key="extra-words" name="arrowDownUp" />,
        <ModalPageIcon key="reversed-extra-words" name="arrowUpDown" />,
      ]}
      open={isOpen}
      initialPageIndex={initialPageIndex}
      closeModal={closeModal}
    />
  );
};

export default ModalEditExtraWords;
