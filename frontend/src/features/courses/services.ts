import api from "../../lib/api";
import type {
  CourseCreatePayload,
  CourseItemType,
  CoursePartType,
  CourseProgressPayload,
  CourseProgressType,
  CourseType,
  CourseUpdatePayload,
  SentenceItemPayload,
} from "./types";

const PATH = "/courses";

export const fetchCourses = async () => {
  const result = await api.get<CourseType[]>(`${PATH}/`);
  return result.data;
};

export const fetchCourse = async (courseId: number) => {
  const result = await api.get<CourseType>(`${PATH}/${courseId}`);
  return result.data;
};

export const createCourse = async (payload: CourseCreatePayload) => {
  const result = await api.post<CourseType>(`${PATH}/`, payload);
  return result.data;
};

export const updateCourse = async (
  courseId: number,
  payload: CourseUpdatePayload,
) => {
  const result = await api.patch<CourseType>(`${PATH}/${courseId}`, payload);
  return result.data;
};

export const fetchCourseProgress = async (courseId: number) => {
  const result = await api.get<CourseProgressType>(
    `${PATH}/${courseId}/progress`,
  );
  return result.data;
};

export const saveCourseProgress = async (
  courseId: number,
  payload: CourseProgressPayload,
) => {
  const result = await api.put<CourseProgressType>(
    `${PATH}/${courseId}/progress`,
    payload,
  );
  return result.data;
};

export const deleteCourse = async (courseId: number) => {
  const result = await api.delete<CourseType>(`${PATH}/${courseId}`);
  return result.data;
};

export const createCoursePart = async (courseId: number, name: string) => {
  const result = await api.post<CoursePartType>(`${PATH}/${courseId}/parts`, {
    name,
  });
  return result.data;
};

export const updateCoursePart = async (partId: number, name: string) => {
  const result = await api.put<CoursePartType>(`${PATH}/parts/${partId}`, {
    name,
  });
  return result.data;
};

export const deleteCoursePart = async (partId: number) => {
  const result = await api.delete<CoursePartType>(`${PATH}/parts/${partId}`);
  return result.data;
};

export const reorderCourseParts = async (
  courseId: number,
  orderedIds: number[],
) => {
  const result = await api.put<CoursePartType[]>(
    `${PATH}/${courseId}/parts/reorder`,
    orderedIds,
  );
  return result.data;
};

export const createCourseItem = async (
  partId: number,
  payload: SentenceItemPayload,
) => {
  const result = await api.post<CourseItemType>(
    `${PATH}/parts/${partId}/items`,
    payload,
  );
  return result.data;
};

export const updateCourseItem = async (
  itemId: number,
  payload: Partial<SentenceItemPayload>,
) => {
  const result = await api.patch<CourseItemType>(
    `${PATH}/items/${itemId}`,
    payload,
  );
  return result.data;
};

export const deleteCourseItem = async (itemId: number) => {
  const result = await api.delete<CourseItemType>(`${PATH}/items/${itemId}`);
  return result.data;
};

export const reorderCourseItems = async (
  partId: number,
  orderedIds: number[],
) => {
  const result = await api.put<CourseItemType[]>(
    `${PATH}/parts/${partId}/items/reorder`,
    orderedIds,
  );
  return result.data;
};
