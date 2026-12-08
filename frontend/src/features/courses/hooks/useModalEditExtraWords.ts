import { useEffect, useState } from "react";

const useModalEditExtraWords = (
  initialWords: string[],
  initialReversedWords: string[],
  isOpen: boolean,
) => {
  const [words, setWords] = useState<string[]>([]);
  const [reversedWords, setReversedWords] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setWords([...initialWords]);
    setReversedWords([...initialReversedWords]);
  }, [initialReversedWords, initialWords, isOpen]);

  const addWord = (reversed: boolean) => {
    const update = reversed ? setReversedWords : setWords;
    update((current) => [...current, ""]);
  };
  const updateWord = (reversed: boolean, index: number, value: string) => {
    const update = reversed ? setReversedWords : setWords;
    update((current) =>
      current.map((word, wordIndex) => (wordIndex === index ? value : word)),
    );
  };
  const removeWord = (reversed: boolean, index: number) => {
    const update = reversed ? setReversedWords : setWords;
    update((current) => current.filter((_, wordIndex) => wordIndex !== index));
  };
  const getWords = (reversed: boolean) =>
    (reversed ? reversedWords : words)
      .map((word) => word.trim())
      .filter(Boolean);

  return {
    words,
    reversedWords,
    addWord,
    updateWord,
    removeWord,
    getWords,
  };
};

export default useModalEditExtraWords;
