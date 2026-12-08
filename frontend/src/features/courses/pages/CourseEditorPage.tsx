import { useMemo, useState } from "react";
import { Reorder } from "motion/react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AddSearchPanel from "../../../components/other/AddSearchPanel";
import Button from "../../../components/Button";
import Icon from "../../../components/Icon";
import IconButton from "../../../components/IconButton";
import Loading from "../../../components/Loading";
import Modal from "../../../components/Modal";
import ModalPage from "../../../components/ModalPage";
import ModalTitle from "../../../components/ModalTitle";
import PageTitle from "../../../components/PageTitle";
import Input from "../../../components/Input";
import ReorderableItem from "../../../components/ReorderableItem";
import { useCourseEditor } from "../hooks/useCourseEditor";
import type { CourseItemType } from "../types";
import CoursePart from "../components/CoursePart";
import useModal from "../../../hooks/useModal";
import ModalAddFormSentenceItem from "../components/modals/ModalAddFormSentenceItem";
import ModalEditFormSentenceItem from "../components/modals/ModalEditFormSentenceItem";
import type { SentenceItemPayload } from "../types";

const CourseEditorPage = () => {
  const { t } = useTranslation();
  const { courseId: courseIdParam } = useParams();
  const courseId = Number(courseIdParam);

  const [selectedPartId, setSelectedPartId] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [partModal, setPartModal] = useState<"add" | "edit" | null>(null);
  const [partName, setPartName] = useState("");

  const {
    data: course,
    isLoading,
    error,
    addPart,
    editPart,
    addItem,
    editItem,
    removeItem,
    reorderItems,
  } = useCourseEditor(courseId);

  const parts = course?.parts ?? [];
  const selectedPart = parts.find((part) => part.id === selectedPartId) ?? null;

  const visibleItems = useMemo(() => {
    const sourceParts = selectedPart ? [selectedPart] : parts;
    const items = sourceParts.flatMap((part) => part.items ?? []);
    const normalizedSearch = searchValue.trim().toLowerCase();

    return items.filter((item) => {
      const answer =
        item.form_sentence_item?.answers?.[0]
          ?.map((token) => token.text)
          .join(" ") ?? "";
      return (
        !normalizedSearch || answer.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [parts, searchValue, selectedPart]);

  const openAddPart = () => {
    setPartName("");
    setPartModal("add");
  };

  const savePart = () => {
    const trimmedName = partName.trim();
    if (!trimmedName) return;

    if (partModal === "add") {
      addPart.mutate(trimmedName, {
        onSuccess: (part) => {
          setSelectedPartId(part.id);
          setPartModal(null);
          setPartName("");
        },
      });
    } else if (partModal === "edit" && selectedPart) {
      editPart.mutate(
        { partId: selectedPart.id, name: trimmedName },
        {
          onSuccess: () => {
            setPartModal(null);
            setPartName("");
          },
        },
      );
    }
  };

  const { isOpen, openModal, closeModal } = useModal();
  const [editingItem, setEditingItem] = useState<CourseItemType | null>(null);
  const [isEditItemOpen, setIsEditItemOpen] = useState(false);

  const openEditItem = (item: CourseItemType) => {
    setEditingItem(item);
    setIsEditItemOpen(true);
  };

  const closeEditItem = () => {
    setIsEditItemOpen(false);
    setEditingItem(null);
  };

  const addSentenceItem = (payload: SentenceItemPayload) => {
    const targetPart = selectedPart ?? parts[0];
    if (!targetPart) return;

    addItem.mutate(
      { partId: targetPart.id, payload },
      {
        onSuccess: () => {
          setSelectedPartId(targetPart.id);
          closeModal();
        },
      },
    );
  };

  const partModalPage = (
    <ModalPage
      title={partModal === "add" ? t("courses.addPart") : t("courses.editPart")}
      content={[
        <div key="part-name">
          <ModalTitle text={t("courses.partName")} />
          <Input
            value={partName}
            onChange={(event) => setPartName(event.target.value)}
            maxLength={60}
            autoFocus
          />
        </div>,
      ]}
      buttons={[
        <Button
          key="save-part"
          text={partModal === "add" ? t("add") : t("save")}
          size="large"
          autoWidth
          disabled={!partName.trim() || addPart.isPending || editPart.isPending}
          onClick={savePart}
        />,
      ]}
      onPressEnter={savePart}
    />
  );

  if (isLoading) return <Loading />;
  if (error || !course) {
    return <p className="text-danger-300">{t("courses.loadError")}</p>;
  }

  return (
    <div className="gap-base flex w-full max-w-2xl flex-col items-center">
      <PageTitle title={course.name} />

      <div className="gap-base-sm flex w-full flex-wrap items-center justify-center">
        <CoursePart
          id={0}
          name={t("courses.allParts")}
          selectedPartId={selectedPartId}
          setSelectedPartId={setSelectedPartId}
        />
        {parts.map((part) => (
          <CoursePart
            key={part.id}
            id={part.id}
            name={part.name}
            selectedPartId={selectedPartId}
            setSelectedPartId={setSelectedPartId}
          />
        ))}
        <IconButton
          icon={<Icon name="plus" className="size-5" />}
          size="small"
          title={t("courses.addPart")}
          onClick={openAddPart}
        />
      </div>

      <AddSearchPanel
        title=""
        onAddClick={
          parts.length
            ? () => {
                if (!selectedPart) setSelectedPartId(parts[0].id);
                openModal();
              }
            : undefined
        }
        onSearchChange={setSearchValue}
      />

      {selectedPart ? (
        <ItemList
          items={visibleItems}
          onReorder={(ids) => {
            if (!searchValue.trim()) {
              reorderItems.mutate({ partId: selectedPart.id, ids });
            }
          }}
          editLabel={t("edit")}
          emptyLabel={t("courses.emptyAnswer")}
          onEdit={openEditItem}
        />
      ) : (
        <div className="flex w-full flex-col items-center gap-0">
          {parts.map((part) => {
            const partItems = visibleItems.filter(
              (item) => item.part_id === part.id,
            );
            if (partItems.length === 0) return null;

            return (
              <ItemList
                key={part.id}
                items={partItems}
                onReorder={(ids) => {
                  if (!searchValue.trim()) {
                    reorderItems.mutate({ partId: part.id, ids });
                  }
                }}
                editLabel={t("edit")}
                emptyLabel={t("courses.emptyAnswer")}
                onEdit={openEditItem}
              />
            );
          })}
        </div>
      )}

      <Modal
        pages={[partModalPage]}
        open={partModal !== null}
        closeModal={() => setPartModal(null)}
      />
      <ModalAddFormSentenceItem
        closeModal={closeModal}
        isOpen={isOpen}
        isPending={addItem.isPending}
        onSave={addSentenceItem}
      />
      <ModalEditFormSentenceItem
        item={editingItem?.form_sentence_item ?? null}
        isOpen={isEditItemOpen && !!editingItem}
        isPending={editItem.isPending || removeItem.isPending}
        closeModal={closeEditItem}
        onSave={(payload) => {
          if (!editingItem) return;
          editItem.mutate(
            { itemId: editingItem.id, payload },
            { onSuccess: closeEditItem },
          );
        }}
        onDelete={() => {
          if (!editingItem) return;
          removeItem.mutate(editingItem.id, { onSuccess: closeEditItem });
        }}
      />
    </div>
  );
};

type ItemListProps = {
  items: CourseItemType[];
  onReorder: (orderedIds: number[]) => void;
  editLabel: string;
  emptyLabel: string;
  onEdit: (item: CourseItemType) => void;
};

const ItemList = ({
  items,
  onReorder,
  editLabel,
  emptyLabel,
  onEdit,
}: ItemListProps) => (
  <Reorder.Group
    axis="y"
    values={items}
    onReorder={(reordered) => onReorder(reordered.map((item) => item.id))}
    className="gap-base-sm flex w-full flex-col items-center"
  >
    {items.map((item) => (
      <ReorderableItem
        key={item.id}
        value={item}
        content={
          <div className="gap-base-sm flex min-w-0 flex-1 items-center">
            <Icon name="list" className="text-brand-300 size-5 shrink-0" />
            <div className="min-w-0 flex-1 truncate">
              {item.form_sentence_item?.answers?.[0]
                ?.map((token) => token.text)
                .join(" ") || emptyLabel}
            </div>
          </div>
        }
        buttons={
          <button className="cursor-pointer">
            <Icon
              name="settings"
              className="size-5"
              onClick={() => onEdit(item)}
            />
          </button>
        }
      />
    ))}
  </Reorder.Group>
);

export default CourseEditorPage;
