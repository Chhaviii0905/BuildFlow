import api from "./api";
import { API_ROUTES } from "../config/apiRoutes";
import type { CommentResponse, CreateCommentRequest, UpdateCommentRequest } from "../types/comment";

interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export const getTaskComments = async (
    taskId: string
): Promise<CommentResponse[]> => {
    const response = await api.get<ApiResponse<CommentResponse[]>>(
        API_ROUTES.COMMENTS.GET_BY_TASK(taskId)
    );

    return response.data.data;
};

export const createComment = async (
    taskId: string,
    request: CreateCommentRequest
): Promise<CommentResponse> => {
    const response = await api.post<ApiResponse<CommentResponse>>(
        API_ROUTES.COMMENTS.CREATE(taskId),
        request
    );

    return response.data.data;
};

export const updateComment = async (
    commentId: string,
    request: UpdateCommentRequest
): Promise<CommentResponse> => {
    const response = await api.put<ApiResponse<CommentResponse>>(
        API_ROUTES.COMMENTS.UPDATE(commentId),
        request
    );

    return response.data.data;
};

export const deleteComment = async (commentId: string): Promise<void> => {
    await api.delete(API_ROUTES.COMMENTS.DELETE(commentId));
};