export type AnswerToken = {
  text: string;
  missing: boolean;
};

export type FormSentenceItemType = {
  id: number;
  translation: string;
  answers: AnswerToken[][];
  reversed_answers: AnswerToken[][];
  extra_words: string[];
  reversed_extra_words: string[];
};

export type CourseItemType = {
  id: number;
  item_type: string;
  user_id: number;
  part_id: number;
  position: number;
  form_sentence_item: FormSentenceItemType | null;
};

export type CoursePartType = {
  id: number;
  name: string;
  user_id: number;
  course_id: number;
  position: number;
  items: CourseItemType[];
};

export type CourseType = {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  language_id: number;
  is_public: boolean;
  parts?: CoursePartType[];
};

export type CourseCreatePayload = {
  name: string;
  description?: string;
  image_url?: string | null;
  language_id: number;
  is_public: boolean;
};

export type CourseUpdatePayload = Partial<CourseCreatePayload>;

export type CourseProgressType = {
  course_id: number;
  user_id: number;
  current_item_id: number | null;
  is_completed: boolean;
};

export type CourseProgressPayload = {
  current_item_id: number | null;
  is_completed: boolean;
};

export type SentenceItemPayload = {
  item_type: "form_sentence";
  translation: string;
  answers: AnswerToken[][];
  reversed_answers: AnswerToken[][];
  extra_words: string[];
  reversed_extra_words: string[];
};
