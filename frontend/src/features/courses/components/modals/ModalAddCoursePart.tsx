import { useEffect, useState } from "react";
import Button from "../../../../components/Button";
import Input from "../../../../components/Input";
import Modal from "../../../../components/Modal";
import ModalPage from "../../../../components/ModalPage";
import ModalTitle from "../../../../components/ModalTitle";
import { useTranslation } from "react-i18next";

type ModalAddCoursePartProps = {
  isOpen: boolean;
  isPending: boolean;
  closeModal: () => void;
  addPart: (name: string) => void;
};

const ModalAddCoursePart = ({
  isOpen,
  isPending,
  closeModal,
  addPart,
}: ModalAddCoursePartProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState("");

  useEffect(() => {
    if (!isOpen) setName("");
  }, [isOpen]);

  const submit = () => {
    const normalizedName = name.trim();
    if (normalizedName) addPart(normalizedName);
  };

  const page = (
    <ModalPage
      title={t("courses.addPart")}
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
          key="add-part"
          text={t("add")}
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

export default ModalAddCoursePart;
