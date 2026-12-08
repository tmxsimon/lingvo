import Button from "../../../components/Button";
import Icon from "../../../components/Icon";
import Input from "../../../components/Input";

type CourseEditorEntryProps = {
  value: string;
  placeholder: string;
  removeLabel: string;
  onChange: (value: string) => void;
  onRemove: () => void;
};

const CourseEditorEntry = ({
  value,
  placeholder,
  removeLabel,
  onChange,
  onRemove,
}: CourseEditorEntryProps) => (
  <div className="border-brand-neutral-200 bg-brand-neutral-100 rounded-base gap-base-sm p-base-sm flex shrink-0 items-center border">
    <Input
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
    <button
      className="cursor-pointer"
      title={removeLabel}
      aria-label={removeLabel}
    >
      <Icon name="close" onClick={onRemove} />
    </button>
  </div>
);

export default CourseEditorEntry;
