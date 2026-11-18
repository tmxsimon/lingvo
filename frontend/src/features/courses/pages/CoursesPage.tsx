import { useEffect, useMemo, useState } from "react";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Reorder } from "motion/react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useModal from "../../../hooks/useModal";
import AddSearchPanel from "../../../components/other/AddSearchPanel";
import Icon from "../../../components/Icon";
import Loading from "../../../components/Loading";
import ModalAddCourse from "../components/modals/ModalAddCourse";
import CourseListItem from "../components/CourseListItem";
import { useLanguageContext } from "../../languages/contexts/languageProvider";
import {
  createCourse,
  deleteCourse,
  fetchCourseProgress,
  fetchCourses,
  saveCourseProgress,
  updateCourse,
} from "../services";
import type { CourseType } from "../types";

const CoursesPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { language } = useLanguageContext();
  const courseModal = useModal();
  const languageId = Number(language);

  const [searchValue, setSearchValue] = useState("");
  const [orderedCourses, setOrderedCourses] = useState<CourseType[]>([]);
  const [editingCourse, setEditingCourse] = useState<CourseType | null>(null);

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: fetchCourses,
    enabled: Number.isInteger(languageId) && languageId > 0,
  });

  const createMutation = useMutation({
    mutationFn: createCourse,
    onSuccess: async (course) => {
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
      courseModal.closeModal();
      setEditingCourse(null);
      navigate(`/courses/${course.id}/edit`);
    },
  });

  const editMutation = useMutation({
    mutationFn: (payload: Parameters<typeof updateCourse>[1]) => {
      if (!editingCourse) throw new Error("No course selected");
      return updateCourse(editingCourse.id, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
      courseModal.closeModal();
      setEditingCourse(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (courseId: number) => deleteCourse(courseId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
      courseModal.closeModal();
      setEditingCourse(null);
    },
  });

  const completeMutation = useMutation({
    mutationFn: (courseId: number) =>
      saveCourseProgress(courseId, {
        current_item_id: null,
        is_completed: true,
      }),
    onSuccess: (progress) => {
      queryClient.setQueryData(
        ["course-progress", progress.course_id],
        progress,
      );
    },
  });

  useEffect(() => {
    setOrderedCourses(
      courses.filter((course) => course.language_id === languageId),
    );
  }, [courses, languageId]);

  const visibleCourses = useMemo(() => {
    const normalizedSearch = searchValue.trim().toLowerCase();
    return orderedCourses.filter((course) => {
      const matchesSearch =
        !normalizedSearch ||
        course.name.toLowerCase().includes(normalizedSearch) ||
        (course.description || "").toLowerCase().includes(normalizedSearch);
      return matchesSearch;
    });
  }, [orderedCourses, searchValue]);

  const courseProgressQueries = useQueries({
    queries: visibleCourses.map((course) => ({
      queryKey: ["course-progress", course.id],
      queryFn: () => fetchCourseProgress(course.id),
    })),
  });

  const reorderVisibleCourses = (reordered: CourseType[]) => {
    const visibleIds = new Set(visibleCourses.map((course) => course.id));
    let reorderedIndex = 0;
    setOrderedCourses((current) =>
      current.map((course) =>
        visibleIds.has(course.id) ? reordered[reorderedIndex++] : course,
      ),
    );
  };

  if (!languageId) {
    return (
      <div className="gap-base flex w-full max-w-2xl flex-col items-center text-center">
        <Icon name="languages" className="text-brand-300 size-12" />
        <h1 className="text-2xl">{t("courses.chooseLanguage")}</h1>
        <Link className="text-brand-300 hover:underline" to="/languages">
          {t("languages.languages")}
        </Link>
      </div>
    );
  }

  return (
    <div className="gap-base flex w-full flex-col items-center">
      <AddSearchPanel
        title={t("courses.courses")}
        onAddClick={() => {
          setEditingCourse(null);
          courseModal.openModal();
        }}
        onSearchChange={setSearchValue}
      />

      {isLoading ? (
        <Loading />
      ) : (
        // ) : error ? (
        //   <p className="text-danger-300">{t("courses.loadError")}</p>
        // ) : visibleCourses.length === 0 ? (
        //   <p className="text-text-secondary py-base-lg text-center">
        //     {searchValue ? t("courses.noSearchResults") : t("courses.empty")}
        //   </p>
        <Reorder.Group
          axis="y"
          values={visibleCourses}
          onReorder={reorderVisibleCourses}
          className="mt-base gap-base-sm flex w-full flex-col items-center"
        >
          {visibleCourses.map((course, index) => (
            <CourseListItem
              key={course.id}
              course={course}
              isCompleted={
                courseProgressQueries[index]?.data?.is_completed ?? false
              }
              isCompleting={completeMutation.isPending}
              editLabel={t("courses.editCourse")}
              enterLabel={t("courses.enterCourse")}
              startLabel={t("courses.startCourse")}
              completeLabel={t("courses.completeCourse")}
              completedLabel={t("courses.completed")}
              onClickEdit={() => {
                setEditingCourse(course);
                courseModal.openModal();
              }}
              onClickComplete={() => completeMutation.mutate(course.id)}
            />
          ))}
        </Reorder.Group>
      )}

      <ModalAddCourse
        isOpen={courseModal.isOpen}
        languageId={languageId}
        course={editingCourse}
        isPending={
          createMutation.isPending ||
          editMutation.isPending ||
          deleteMutation.isPending
        }
        isError={
          createMutation.isError ||
          editMutation.isError ||
          deleteMutation.isError
        }
        closeModal={() => {
          courseModal.closeModal();
          setEditingCourse(null);
        }}
        saveCourse={(payload) => {
          if (editingCourse) editMutation.mutate(payload);
          else createMutation.mutate(payload);
        }}
        deleteCourse={
          editingCourse
            ? () => deleteMutation.mutate(editingCourse.id)
            : undefined
        }
      />
    </div>
  );
};

export default CoursesPage;
