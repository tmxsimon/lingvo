import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createCourseItem,
  createCoursePart,
  deleteCourseItem,
  fetchCourse,
  reorderCourseItems,
  updateCourseItem,
  updateCoursePart,
} from "../services";
import type { SentenceItemPayload } from "../types";

export const useCourseEditor = (courseId: number) => {
  const queryClient = useQueryClient();
  const courseQueryKey = ["course", courseId];

  const courseQuery = useQuery({
    queryKey: courseQueryKey,
    queryFn: () => fetchCourse(courseId),
    enabled: Number.isInteger(courseId) && courseId > 0,
  });

  const refreshCourse = () =>
    queryClient.invalidateQueries({ queryKey: courseQueryKey });

  const addPart = useMutation({
    mutationFn: (name: string) => createCoursePart(courseId, name),
    onSuccess: refreshCourse,
  });

  const editPart = useMutation({
    mutationFn: ({ partId, name }: { partId: number; name: string }) =>
      updateCoursePart(partId, name),
    onSuccess: refreshCourse,
  });

  const addItem = useMutation({
    mutationFn: ({
      partId,
      payload,
    }: {
      partId: number;
      payload: SentenceItemPayload;
    }) => createCourseItem(partId, payload),
    onSuccess: refreshCourse,
  });

  const editItem = useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: number;
      payload: Partial<SentenceItemPayload>;
    }) => updateCourseItem(itemId, payload),
    onSuccess: refreshCourse,
  });

  const removeItem = useMutation({
    mutationFn: (itemId: number) => deleteCourseItem(itemId),
    onSuccess: refreshCourse,
  });

  const reorderItems = useMutation({
    mutationFn: ({ partId, ids }: { partId: number; ids: number[] }) =>
      reorderCourseItems(partId, ids),
    onSuccess: refreshCourse,
  });

  return {
    ...courseQuery,
    addPart,
    editPart,
    addItem,
    editItem,
    removeItem,
    reorderItems,
  };
};
