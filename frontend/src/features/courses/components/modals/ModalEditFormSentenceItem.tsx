import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../../../components/Button";
import Input from "../../../../components/Input";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalPageIcon from "../../../../components/ModalPageIcon";
import ModalTitle from "../../../../components/ModalTitle";
import useModal from "../../../../hooks/useModal";
import useModalEditFormSentenceItem from "../../hooks/useModalEditFormSentenceItem";
import type { FormSentenceItemType, SentenceItemPayload } from "../../types";
import ModalEditAnswers from "./ModalEditAnswers";
import ModalEditExtraWords from "./ModalEditExtraWords";

type ModalEditFormSentenceItemProps = {
  item: FormSentenceItemType | null;
  isOpen: boolean;
  isPending?: boolean;
  closeModal: () => void;
  onSave: (payload: SentenceItemPayload) => void;
  onDelete?: () => void;
};

const ModalEditFormSentenceItem = ({
  item,
  isOpen,
  isPending = false,
  closeModal,
  onSave,
  onDelete,
}: ModalEditFormSentenceItemProps) => {
  const { t } = useTranslation();
  const [isReversedPage, setIsReversedPage] = useState(false);
  const {
    isOpen: isOpenAnswers,
    openModal: openModalAnswers,
    closeModal: closeModalAnswers,
  } = useModal();
  const {
    isOpen: isOpenExtraWords,
    openModal: openModalExtraWords,
    closeModal: closeModalExtraWords,
  } = useModal();
  const {
    translation,
    setTranslation,
    answers,
    setAnswers,
    reversedAnswers,
    setReversedAnswers,
    extraWords,
    setExtraWords,
    reversedExtraWords,
    setReversedExtraWords,
  } = useModalEditFormSentenceItem(item, isOpen);

  const save = () => {
    onSave({
      item_type: "form_sentence",
      translation: translation.trim(),
      answers: answers.filter((answer) => answer.length > 0),
      reversed_answers: reversedAnswers.filter((answer) => answer.length > 0),
      extra_words: extraWords,
      reversed_extra_words: reversedExtraWords,
    });
  };

  const makePage = (reversed: boolean) => (
    <ModalPage
      title={
        reversed
          ? t("courses.reversedAnswers")
          : item
            ? t("courses.editSentence")
            : t("courses.newSentence")
      }
      content={[
        <div key="sentence-item-settings" className="gap-base flex flex-col">
          <ModalTitle text={t("courses.translation")} />
          <Input
            value={translation}
            onChange={(event) => setTranslation(event.target.value)}
            placeholder={t("courses.translationPlaceholder")}
          />
          <Button
            text={
              reversed ? t("courses.reversedAnswers") : t("courses.answers")
            }
            style="secondary"
            onClick={openModalAnswers}
          />
          <Button
            text={t("courses.extraWords")}
            style="secondary"
            onClick={openModalExtraWords}
          />
          <div className="text-brand-neutral-300 text-sm">
            {reversed ? t("courses.reversedAnswers") : t("courses.answers")}:{" "}
            {
              (reversed ? reversedAnswers : answers).filter(
                (answer) => answer.length > 0,
              ).length
            }
            <span className="mx-2">|</span>
            {t("courses.extraWords")}: {extraWords.length}
            {reversed ? ` / ${reversedExtraWords.length}` : ""}
          </div>
        </div>,
      ]}
      buttons={[
        ...(onDelete
          ? [
              <Button
                key="delete-sentence"
                text={t("delete")}
                confirm
                theme="danger"
                size="large"
                autoWidth
                disabled={isPending}
                onClick={onDelete}
              />,
            ]
          : []),
        <Button
          key="save-sentence"
          text={t("courses.saveSentence")}
          size="large"
          autoWidth
          disabled={isPending || !answers.some((answer) => answer.length > 0)}
          onClick={save}
        />,
      ]}
      onPressEnter={save}
    />
  );

  return (
    <>
      <Modal
        pages={[makePage(false), makePage(true)]}
        open={isOpen && !isOpenAnswers && !isOpenExtraWords}
        initialPageIndex={isReversedPage ? 1 : 0}
        closeModal={closeModal}
        pagesIcons={[
          <ModalPageIcon
            key="answers"
            name="arrowDownUp"
            onClick={() => setIsReversedPage(false)}
          />,
          <ModalPageIcon
            key="reversed-answers"
            name="arrowUpDown"
            onClick={() => setIsReversedPage(true)}
          />,
        ]}
      />
      <ModalEditAnswers
        answers={answers}
        reversedAnswers={reversedAnswers}
        isOpen={isOpen && isOpenAnswers}
        initialPageIndex={isReversedPage ? 1 : 0}
        isPending={isPending}
        closeModal={closeModalAnswers}
        onSave={(nextAnswers, nextReversedAnswers) => {
          setAnswers(nextAnswers);
          setReversedAnswers(nextReversedAnswers);
          closeModalAnswers();
        }}
      />
      <ModalEditExtraWords
        words={extraWords}
        reversedWords={reversedExtraWords}
        isOpen={isOpen && isOpenExtraWords}
        initialPageIndex={isReversedPage ? 1 : 0}
        isPending={isPending}
        closeModal={closeModalExtraWords}
        onSave={(nextWords, nextReversedWords) => {
          setExtraWords(nextWords);
          setReversedExtraWords(nextReversedWords);
          closeModalExtraWords();
        }}
      />
    </>
  );
};

export default ModalEditFormSentenceItem;
