import { Link } from "react-router-dom";
import Icon from "../../../components/Icon";
import ReorderableItem from "../../../components/ReorderableItem";
import type { CourseType } from "../types";

type CourseListItemProps = {
  course: CourseType;
  isCompleted: boolean;
  isCompleting: boolean;
  editLabel: string;
  enterLabel: string;
  startLabel: string;
  completeLabel: string;
  completedLabel: string;
  onClickEdit: () => void;
  onClickComplete: () => void;
};

const CourseListItem = ({
  course,
  isCompleted,
  isCompleting,
  editLabel,
  enterLabel,
  startLabel,
  completeLabel,
  completedLabel,
  onClickEdit,
  onClickComplete,
}: CourseListItemProps) => {
  const buttons = (
    <div className="flex">
      <button
        type="button"
        className="cursor-pointer"
        title={editLabel}
        aria-label={editLabel}
        onClick={onClickEdit}
      >
        <Icon name="settings" className="size-6" />
      </button>
      <Link
        to={`/courses/${course.id}/edit`}
        className="cursor-pointer"
        title={enterLabel}
        aria-label={enterLabel}
      >
        <Icon name="change" className="size-6" />
      </Link>
      <Link
        to={`/courses/${course.id}`}
        className="cursor-pointer"
        title={startLabel}
        aria-label={startLabel}
      >
        <Icon name="arrowRight" className="size-6" />
      </Link>
    </div>
  );

  return (
    <ReorderableItem
      value={course}
      content={<div className="truncate">{course.name}</div>}
      buttons={buttons}
    />
  );
};

export default CourseListItem;
