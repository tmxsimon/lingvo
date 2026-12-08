import { useEffect, useState } from "react";
import type { AnswerToken, FormSentenceItemType } from "../types";

const copyAnswers = (answers: AnswerToken[][] | undefined) =>
  answers?.map((answer) => answer.map((token) => ({ ...token }))) ?? [];

const useModalEditFormSentenceItem = (
  item: FormSentenceItemType | null,
  isOpen: boolean,
) => {
  const [translation, setTranslation] = useState("");
  const [answers, setAnswers] = useState<AnswerToken[][]>([]);
  const [reversedAnswers, setReversedAnswers] = useState<AnswerToken[][]>([]);
  const [extraWords, setExtraWords] = useState<string[]>([]);
  const [reversedExtraWords, setReversedExtraWords] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setTranslation(item?.translation ?? "");
    setAnswers(copyAnswers(item?.answers));
    setReversedAnswers(copyAnswers(item?.reversed_answers));
    setExtraWords(item?.extra_words ? [...item.extra_words] : []);
    setReversedExtraWords(
      item?.reversed_extra_words ? [...item.reversed_extra_words] : [],
    );
  }, [isOpen, item]);

  return {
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
  };
};

export default useModalEditFormSentenceItem;
