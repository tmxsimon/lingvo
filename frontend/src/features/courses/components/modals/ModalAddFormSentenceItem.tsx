import type { SentenceItemPayload } from "../../types";
import ModalEditFormSentenceItem from "./ModalEditFormSentenceItem";

type ModalAddFormSentenceItemProps = {
  isOpen: boolean;
  closeModal: () => void;
  isPending?: boolean;
  onSave: (payload: SentenceItemPayload) => void;
};

const ModalAddFormSentenceItem = ({
  isOpen,
  closeModal,
  isPending = false,
  onSave,
}: ModalAddFormSentenceItemProps) => {
  return (
    <ModalEditFormSentenceItem
      item={null}
      isOpen={isOpen}
      isPending={isPending}
      closeModal={closeModal}
      onSave={onSave}
    />
  );
};

export default ModalAddFormSentenceItem;
