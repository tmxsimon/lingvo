import { useEffect, useState } from "react";
import type { AnswerToken } from "../types";

const copyAnswers = (answers: AnswerToken[][]) =>
  answers.map((answer) => answer.map((token) => ({ ...token })));

const useModalEditAnswers = (
  initialAnswers: AnswerToken[][],
  initialReversedAnswers: AnswerToken[][],
  isOpen: boolean,
) => {
  const [answers, setAnswers] = useState<AnswerToken[][]>([]);
  const [reversedAnswers, setReversedAnswers] = useState<AnswerToken[][]>([]);
  const [answerTexts, setAnswerTexts] = useState<string[]>([]);
  const [reversedAnswerTexts, setReversedAnswerTexts] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const nextAnswers = copyAnswers(initialAnswers);
    const nextReversedAnswers = copyAnswers(initialReversedAnswers);
    setAnswers(nextAnswers);
    setReversedAnswers(nextReversedAnswers);
    setAnswerTexts(
      nextAnswers.map((answer) => answer.map((token) => token.text).join(" ")),
    );
    setReversedAnswerTexts(
      nextReversedAnswers.map((answer) =>
        answer.map((token) => token.text).join(" "),
      ),
    );
  }, [initialAnswers, initialReversedAnswers, isOpen]);

  const updateAnswer = (
    reversed: boolean,
    answerIndex: number,
    text: string,
  ) => {
    const update = reversed ? setReversedAnswers : setAnswers;
    const updateTexts = reversed ? setReversedAnswerTexts : setAnswerTexts;
    updateTexts((current) =>
      current.map((answerText, index) =>
        index === answerIndex ? text : answerText,
      ),
    );
    update((current) =>
      current.map((answer, index) => {
        if (index !== answerIndex) return answer;
        const words = text.trim().split(/\s+/).filter(Boolean);
        return words.map((word, wordIndex) => ({
          text: word,
          missing: answer[wordIndex]?.missing ?? false,
        }));
      }),
    );
  };

  const addAnswer = (reversed: boolean) => {
    const update = reversed ? setReversedAnswers : setAnswers;
    const updateTexts = reversed ? setReversedAnswerTexts : setAnswerTexts;
    update((current) => [...current, []]);
    updateTexts((current) => [...current, ""]);
  };

  const removeAnswer = (reversed: boolean, answerIndex: number) => {
    const update = reversed ? setReversedAnswers : setAnswers;
    const updateTexts = reversed ? setReversedAnswerTexts : setAnswerTexts;
    update((current) => current.filter((_, index) => index !== answerIndex));
    updateTexts((current) =>
      current.filter((_, index) => index !== answerIndex),
    );
  };

  const toggleMissing = (
    reversed: boolean,
    answerIndex: number,
    wordIndex: number,
  ) => {
    const update = reversed ? setReversedAnswers : setAnswers;
    update((current) =>
      current.map((answer, index) =>
        index === answerIndex
          ? answer.map((token, tokenIndex) =>
              tokenIndex === wordIndex
                ? { ...token, missing: !token.missing }
                : token,
            )
          : answer,
      ),
    );
  };

  return {
    answers,
    reversedAnswers,
    answerTexts,
    reversedAnswerTexts,
    updateAnswer,
    addAnswer,
    removeAnswer,
    toggleMissing,
  };
};

export default useModalEditAnswers;
