export interface Notification {
    id: string;
    taskId: string;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    createdAtUtc: string;
}

export interface NotificationListResponse {
    success: boolean;
    message: string;
    data: Notification[];
}

export interface UnreadCountResponse {
    success: boolean;
    message: string;
    data: {
        unreadCount: number;
    };
}