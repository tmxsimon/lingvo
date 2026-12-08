import Button from "../../../components/Button";
import Icon from "../../../components/Icon";
import IconButton from "../../../components/IconButton";
import type { CoursePartType } from "../types";

type CoursePartSelectorProps = {
  parts: CoursePartType[];
  selectedPartId: number | null;
  allLabel: string;
  addLabel: string;
  onSelect: (partId: number | null) => void;
  onAdd: () => void;
};

const CoursePartSelector = ({
  parts,
  selectedPartId,
  allLabel,
  addLabel,
  onSelect,
  onAdd,
}: CoursePartSelectorProps) => (
  <div className="gap-base-sm flex w-full flex-wrap items-center justify-center">
    <Button
      text={allLabel}
      size="small"
      style={selectedPartId === null ? "primary" : "tertiary"}
      onClick={() => onSelect(null)}
      className="shrink-0"
    />
    {parts.map((part) => (
      <Button
        key={part.id}
        text={part.name}
        size="small"
        style={selectedPartId === part.id ? "primary" : "tertiary"}
        onClick={() => onSelect(part.id)}
        className="max-w-48 shrink-0 truncate"
      />
    ))}
    <IconButton
      icon={<Icon name="plus" className="size-5" />}
      size="small"
      title={addLabel}
      aria-label={addLabel}
      onClick={onAdd}
      className="shrink-0"
    />
  </div>
);

export default CoursePartSelector;
