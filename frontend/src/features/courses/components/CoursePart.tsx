import Button from "../../../components/Button";

type CoursePartProps = {
  id: number;
  name: string;
  selectedPartId: number | null;
  setSelectedPartId: (partId: number) => void;
};

const CoursePart = ({
  id,
  name,
  selectedPartId,
  setSelectedPartId,
}: CoursePartProps) => {
  return (
    <Button
      key={id}
      text={name}
      size="small"
      style={selectedPartId === id ? "primary" : "tertiary"}
      onClick={() => setSelectedPartId(id)}
      className="max-w-48 min-w-12 shrink-0 truncate"
    />
  );
};

export default CoursePart;
