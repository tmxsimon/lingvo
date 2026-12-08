import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Button from "../../../components/Button";
import Icon from "../../../components/Icon";
import Loading from "../../../components/Loading";
import {
  fetchCourse,
  fetchCourseProgress,
  saveCourseProgress,
} from "../services";
import type { CourseItemType, CourseProgressPayload } from "../types";

type WordOption = {
  id: string;
  text: string;
};

const shuffle = <T,>(items: T[]) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index],
    ];
  }
  return shuffled;
};

const CoursePlayPage = () => {
  const { t } = useTranslation();
  const { courseId: courseIdParam } = useParams();
  const courseId = Number(courseIdParam);
  const queryClient = useQueryClient();

  const courseQuery = useQuery({
    queryKey: ["course", courseId],
    queryFn: () => fetchCourse(courseId),
    enabled: Number.isInteger(courseId) && courseId > 0,
  });
  const progressQuery = useQuery({
    queryKey: ["course-progress", courseId],
    queryFn: () => fetchCourseProgress(courseId),
    enabled: Number.isInteger(courseId) && courseId > 0,
  });

  const courseItems = useMemo(
    () =>
      (courseQuery.data?.parts ?? [])
        .flatMap((part) => part.items ?? [])
        .filter(
          (
            item,
          ): item is CourseItemType & {
            form_sentence_item: NonNullable<
              CourseItemType["form_sentence_item"]
            >;
          } =>
            item.item_type === "form_sentence" &&
            item.form_sentence_item !== null,
        ),
    [courseQuery.data],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [wordOptions, setWordOptions] = useState<WordOption[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<"correct" | "incorrect" | null>(
    null,
  );
  const currentItem = courseItems[currentIndex];
  const sentenceItem = currentItem?.form_sentence_item;

  const progressMutation = useMutation({
    mutationFn: (payload: CourseProgressPayload) =>
      saveCourseProgress(courseId, payload),
    onSuccess: (progress) => {
      queryClient.setQueryData(["course-progress", courseId], progress);
    },
  });

  useEffect(() => {
    const progress = progressQuery.data;
    if (!progress) return;
    const savedIndex = courseItems.findIndex(
      (item) => item.id === progress.current_item_id,
    );
    setCurrentIndex(savedIndex >= 0 ? savedIndex : 0);
    setSelectedIds([]);
    setFeedback(null);
  }, [courseItems, progressQuery.data]);

  useEffect(() => {
    if (!sentenceItem) {
      setWordOptions([]);
      return;
    }
    const answer =
      sentenceItem.answers.find((candidate) => candidate.length > 0) ?? [];
    const options = [
      ...answer.map((token, index) => ({
        id: `answer-${index}`,
        text: token.text,
      })),
      ...sentenceItem.extra_words.map((text, index) => ({
        id: `extra-${index}`,
        text,
      })),
    ];
    setWordOptions(shuffle(options));
    setSelectedIds([]);
    setFeedback(null);
  }, [currentItem?.id, sentenceItem]);

  const selectedWords = selectedIds
    .map((id) => wordOptions.find((option) => option.id === id))
    .filter((option): option is WordOption => option !== undefined);
  const availableWords = wordOptions.filter(
    (option) => !selectedIds.includes(option.id),
  );

  const checkAnswer = () => {
    if (!sentenceItem || selectedWords.length === 0) return;
    const response = selectedWords.map((word) => word.text).join(" ");
    const isCorrect = sentenceItem.answers.some(
      (answer) =>
        answer
          .map((token) => token.text)
          .join(" ")
          .toLowerCase() === response.toLowerCase(),
    );
    setFeedback(isCorrect ? "correct" : "incorrect");
  };

  const advance = () => {
    const nextItem = courseItems[currentIndex + 1];
    progressMutation.mutate({
      current_item_id: nextItem?.id ?? null,
      is_completed: !nextItem,
    });
  };

  const playAgain = () => {
    progressMutation.mutate({
      current_item_id: courseItems[0]?.id ?? null,
      is_completed: false,
    });
  };

  if (courseQuery.isLoading || progressQuery.isLoading) return <Loading />;
  if (courseQuery.error || progressQuery.error || !courseQuery.data) {
    return <p className="text-danger-300">{t("courses.loadError")}</p>;
  }

  const course = courseQuery.data;
  const isCompleted = progressQuery.data?.is_completed ?? false;
  const progressPercent = courseItems.length
    ? (currentIndex / courseItems.length) * 100
    : 0;

  return (
    <div className="pb-base-lg border-brand-neutral-200 backdrop-blur-base rounded-base h-screen-no-navbar-page flex w-full max-w-192 flex-col items-center border backdrop-brightness-95">
      <header className="px-base pt-base gap-base-sm flex w-full max-w-2xl flex-col">
        <div className="gap-base flex items-center">
          <Link to="/courses" title={t("courses.courses")}>
            <Icon name="close" className="text-brand-neutral-300 size-7" />
          </Link>
          <div className="text-brand-neutral-300 min-w-0 flex-1 truncate text-sm">
            {course.name}
          </div>
          <div className="text-brand-neutral-300 shrink-0 text-sm">
            {courseItems.length
              ? `${Math.min(currentIndex + 1, courseItems.length)}/${courseItems.length}`
              : "0/0"}
          </div>
        </div>
        <div className="bg-brand-neutral-200 h-2 overflow-hidden rounded-full">
          <div
            className="bg-brand-300 h-full rounded-full transition-[width]"
            style={{ width: `${isCompleted ? 100 : progressPercent}%` }}
          />
        </div>
      </header>

      {isCompleted ? (
        <main className="px-base gap-base flex w-full max-w-2xl flex-1 flex-col items-center justify-center text-center">
          <Icon name="signUp" className="text-brand-300 size-12" />
          <h1 className="text-2xl">{t("courses.courseComplete")}</h1>
          <Button
            text={t("courses.playAgain")}
            onClick={playAgain}
            disabled={progressMutation.isPending || courseItems.length === 0}
          />
        </main>
      ) : !sentenceItem ? (
        <main className="px-base gap-base flex w-full max-w-2xl flex-1 flex-col items-center justify-center text-center">
          <p className="text-text-secondary">{t("courses.noExercises")}</p>
          <Link
            className="text-brand-300 hover:underline"
            to={`/courses/${courseId}/edit`}
          >
            {t("courses.editCourse")}
          </Link>
        </main>
      ) : (
        <>
          <main className="px-base flex w-full max-w-2xl flex-1 flex-col">
            <section className="pt-10">
              <p className="text-brand-neutral-300 text-sm">
                {t("courses.translation")}
              </p>
              <h1 className="mt-base text-2xl font-semibold">
                {sentenceItem.translation}
              </h1>
              <p className="mt-base text-brand-neutral-300 text-sm">
                {t("courses.formSentencePrompt")}
              </p>
            </section>

            <section
              aria-label={t("courses.formSentencePrompt")}
              className="mt-base gap-base-sm border-brand-300 py-base-sm flex min-h-28 flex-wrap content-start border-b-2"
            >
              {selectedWords.map((word, index) => (
                <button
                  key={word.id}
                  type="button"
                  className="border-brand-neutral-200 bg-brand-neutral-100 rounded-base px-base py-base-sm h-11 min-w-12 cursor-pointer border"
                  title={t("courses.removeWord")}
                  onClick={() => {
                    setSelectedIds((ids) => ids.filter((id) => id !== word.id));
                    setFeedback(null);
                  }}
                >
                  <span className="sr-only">{index + 1}. </span>
                  {word.text}
                </button>
              ))}
            </section>

            <section
              aria-label={t("courses.wordBank")}
              className="gap-base-sm py-base mt-auto flex min-h-28 flex-wrap content-start items-start justify-center"
            >
              {availableWords.map((word) => (
                <button
                  key={word.id}
                  type="button"
                  className="border-brand-neutral-200 bg-brand-neutral-100 rounded-base px-base py-base-sm h-11 min-w-12 cursor-pointer border shadow-sm active:translate-y-0.5"
                  onClick={() => {
                    setSelectedIds((ids) => [...ids, word.id]);
                    setFeedback(null);
                  }}
                >
                  {word.text}
                </button>
              ))}
            </section>
          </main>

          <footer className="px-base border-brand-neutral-200 pt-base w-full max-w-2xl border-t">
            <div className="gap-base flex min-h-14 items-center justify-between">
              <p
                className={`text-sm ${feedback === "correct" ? "text-brand-300" : feedback === "incorrect" ? "text-danger-300" : "text-brand-neutral-300"}`}
                aria-live="polite"
              >
                {feedback === "correct"
                  ? t("courses.correctAnswer")
                  : feedback === "incorrect"
                    ? t("courses.incorrectAnswer")
                    : progressMutation.isError
                      ? t("courses.saveError")
                      : ""}
              </p>
              <Button
                text={
                  feedback === "correct"
                    ? t("courses.continueCourse")
                    : feedback === "incorrect"
                      ? t("courses.tryAgain")
                      : t("courses.checkAnswer")
                }
                disabled={
                  progressMutation.isPending ||
                  (feedback === null && selectedWords.length === 0)
                }
                onClick={() => {
                  if (feedback === "correct") advance();
                  else if (feedback === "incorrect") {
                    setSelectedIds([]);
                    setFeedback(null);
                  } else checkAnswer();
                }}
              />
            </div>
          </footer>
        </>
      )}
    </div>
  );
};

export default CoursePlayPage;
