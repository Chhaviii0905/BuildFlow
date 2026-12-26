export interface CommentResponse {
    id: string;
    taskItemId: string;
    userId: string;
    authorName: string;
    content: string;
    createdAtUtc: string;
}

export interface CreateCommentRequest {
    content: string;
}

export interface UpdateCommentRequest {
    content: string;
}