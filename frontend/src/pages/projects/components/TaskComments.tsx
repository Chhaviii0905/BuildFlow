import { useEffect, useState } from "react";
import { MessageCircle, Pencil, Trash2, Send, RefreshCw } from "lucide-react";
import { createComment, deleteComment, getTaskComments, updateComment } from "../../../services/commentService";
import type { CommentResponse } from "../../../types/comment";
import { confirmAction, showToast, showError } from "../../../utils/swal";
import "./TaskComments.css";

interface TaskCommentsProps {
    taskId: string;
    currentUserId: string;
}

const getErrorMessage = (err: unknown) => {
    const apiError = err as {
        response?: { data?: { message?: string } };
        message?: string;
    };

    return apiError.response?.data?.message ||
        apiError.message ||
        "Unable to process comment.";
};

function TaskComments({ taskId, currentUserId }: TaskCommentsProps) {
    const [comments, setComments] = useState<CommentResponse[]>([]);
    const [content, setContent] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadComments = async () => {
            try {
                const response = await getTaskComments(taskId);
                setComments(response);
            } catch (err) {
                showError("Unable to load comments", getErrorMessage(err));
            } finally {
                setLoading(false);
            }
        };

        void loadComments();
    }, [taskId]);

    const handleAddComment = async () => {
        if (!content.trim()) return;

        try {
            setSaving(true);
            const comment = await createComment(taskId, {
                content: content.trim()
            });

            setComments(previous => [...previous, comment]);
            setContent("");
            showToast("Comment added successfully.");
        } catch (err) {
            showError("Unable to add comment", getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateComment = async (commentId: string) => {
        if (!editContent.trim()) return;

        try {
            setSaving(true);
            const updated = await updateComment(commentId, {
                content: editContent.trim()
            });

            setComments(previous =>
                previous.map(comment =>
                    comment.id === commentId ? updated : comment
                )
            );

            setEditingId(null);
            setEditContent("");
            showToast("Comment updated successfully.");
        } catch (err) {
            showError("Unable to update comment", getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteComment = async (commentId: string) => {
        const result = await confirmAction(
            "Delete comment?",
            "This comment will be permanently deleted.",
            "Yes, delete it",
            "#dc3545"
        );

        if (!result.isConfirmed) return;

        try {
            await deleteComment(commentId);

            setComments(prev =>
                prev.filter(comment => comment.id !== commentId)
            );

            showToast("Comment deleted successfully.");
        } catch {
            showError("Unable to delete comment", "Please try again.");
        }
    };

    return (
        <div className="task-comments">
            <div className="task-comments-heading">
                <MessageCircle size={15} />
                <span>Comments ({comments.length})</span>
            </div>

            {loading ? (
                <div className="comments-loading">
                    <RefreshCw size={15} className="tasks-spinner" />
                    Loading comments...
                </div>
            ) : (
                <>
                    {comments.length === 0 ? (
                        <p className="comments-empty">
                            No comments yet. Start the discussion.
                        </p>
                    ) : (
                        <div className="comments-list">
                            {comments.map(comment => {
                                const isAuthor = comment.userId === currentUserId;

                                return (
                                    <div className="comment-item" key={comment.id}>
                                        <div className="comment-avatar">
                                            {comment.authorName.charAt(0).toUpperCase()}
                                        </div>

                                        <div className="comment-content">
                                            <div className="comment-meta">
                                                <strong>{comment.authorName}</strong>
                                                <span>
                                                    {new Date(comment.createdAtUtc).toLocaleString()}
                                                </span>
                                            </div>

                                            {editingId === comment.id ? (
                                                <div className="comment-edit">
                                                    <textarea
                                                        value={editContent}
                                                        onChange={event =>
                                                            setEditContent(event.target.value)
                                                        }
                                                        maxLength={2000}
                                                    />

                                                    <button
                                                        onClick={() => handleUpdateComment(comment.id)}
                                                        disabled={saving || !editContent.trim()}
                                                    >
                                                        Save
                                                    </button>

                                                    <button
                                                        className="comment-cancel"
                                                        onClick={() => setEditingId(null)}
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <>
                                                    <p>{comment.content}</p>

                                                    {isAuthor && (
                                                        <div className="comment-actions">
                                                            <button
                                                                onClick={() => {
                                                                    setEditingId(comment.id);
                                                                    setEditContent(comment.content);
                                                                }}
                                                                title="Edit comment"
                                                            >
                                                                <Pencil size={13} />
                                                                Edit
                                                            </button>

                                                            <button
                                                                onClick={() =>
                                                                    handleDeleteComment(comment.id)
                                                                }
                                                                title="Delete comment"
                                                            >
                                                                <Trash2 size={13} />
                                                                Delete
                                                            </button>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div className="comment-compose">
                        <textarea
                            value={content}
                            onChange={event => setContent(event.target.value)}
                            placeholder="Write a comment..."
                            maxLength={2000}
                            rows={1}
                        />

                        <button
                            onClick={handleAddComment}
                            disabled={saving || !content.trim()}
                        >
                            <Send size={14} />
                            Comment
                        </button>
                    </div>
                </>
            )}

        </div>
    );
}

export default TaskComments;