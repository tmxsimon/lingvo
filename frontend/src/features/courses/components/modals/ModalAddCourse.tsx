import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../../../../components/Button";
import Input from "../../../../components/Input";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalTitle from "../../../../components/ModalTitle";
import type { CourseCreatePayload, CourseType } from "../../types";

type ModalAddCourseProps = {
  isOpen: boolean;
  languageId: number;
  course?: CourseType | null;
  isPending: boolean;
  isError: boolean;
  closeModal: () => void;
  saveCourse: (payload: CourseCreatePayload) => void;
  deleteCourse?: () => void;
};

const ModalAddCourse = ({
  isOpen,
  languageId,
  course = null,
  isPending,
  isError,
  closeModal,
  saveCourse,
  deleteCourse,
}: ModalAddCourseProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setName(course?.name ?? "");
    setDescription(course?.description ?? "");
    setIsPublic(course?.is_public ?? false);
  }, [course, isOpen]);

  const submit = () => {
    const normalizedName = name.trim();
    const selectedLanguageId = course?.language_id ?? languageId;
    if (!normalizedName || !selectedLanguageId) return;

    saveCourse({
      name: normalizedName,
      description: description.trim() || undefined,
      language_id: selectedLanguageId,
      is_public: isPublic,
    });
  };

  const page = (
    <ModalPage
      title={course ? t("courses.editCourse") : t("courses.newCourse")}
      content={[
        <div key="course-name">
          <ModalTitle text={t("courses.courseName")} />
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            autoFocus
          />
        </div>,
        <div key="course-description">
          <ModalTitle text={t("courses.description")} />
          <textarea
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="p-base-sm rounded-base-sm border-brand-neutral-200 bg-brand-neutral-100 min-h-20 w-full resize-y border"
          />
        </div>,
        // <label
        //   key="course-public"
        //   className="gap-base-sm flex items-center text-sm"
        // >
        //   <Checkbox
        //     checked={isPublic}
        //     onChange={(event) => setIsPublic(event.target.checked)}
        //   />
        //   {t("courses.makePublic")}
        // </label>,
        ...(isError
          ? [
              <p key="error" className="text-danger-300 text-sm">
                {t("courses.saveError")}
              </p>,
            ]
          : []),
      ]}
      buttons={[
        ...(course && deleteCourse
          ? [
              <Button
                key="delete-course"
                text={t("delete")}
                theme="danger"
                size="large"
                confirm
                autoWidth
                disabled={isPending}
                onClick={deleteCourse}
              />,
            ]
          : []),
        <Button
          key="save-course"
          text={course ? t("save") : t("add")}
          size="large"
          autoWidth
          disabled={!name.trim() || isPending}
          onClick={submit}
        />,
      ]}
      onPressEnter={submit}
    />
  );

  return <Modal pages={[page]} open={isOpen} closeModal={closeModal} />;
};

export default ModalAddCourse;
