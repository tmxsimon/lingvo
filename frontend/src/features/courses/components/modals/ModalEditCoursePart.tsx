import { useEffect, useState } from "react";
import Button from "../../../../components/Button";
import Input from "../../../../components/Input";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalTitle from "../../../../components/ModalTitle";
import { useTranslation } from "react-i18next";
import type { CoursePartType } from "../../types";

type ModalEditCoursePartProps = {
  part: CoursePartType | null;
  isOpen: boolean;
  isPending: boolean;
  closeModal: () => void;
  editPart: (partId: number, name: string) => void;
};

const ModalEditCoursePart = ({
  part,
  isOpen,
  isPending,
  closeModal,
  editPart,
}: ModalEditCoursePartProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState("");

  useEffect(() => {
    setName(part?.name || "");
  }, [part, isOpen]);

  const submit = () => {
    const normalizedName = name.trim();
    if (part && normalizedName) editPart(part.id, normalizedName);
  };

  const page = (
    <ModalPage
      title={t("courses.editPart")}
      content={[
        <div key="part-name">
          <ModalTitle text={t("courses.partName")} />
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            required
            autoFocus
          />
        </div>,
      ]}
      buttons={[
        <Button
          key="save-part"
          text={t("save")}
          size="large"
          autoWidth
          disabled={!part || !name.trim() || isPending}
          onClick={submit}
        />,
      ]}
      onPressEnter={submit}
    />
  );

  return <Modal pages={[page]} open={isOpen} closeModal={closeModal} />;
};

export default ModalEditCoursePart;
