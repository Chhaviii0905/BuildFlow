
import notificationApi from "./notificationApi";
import { API_ROUTES } from "../config/apiRoutes";

import type {
  NotificationListResponse,
  UnreadCountResponse
} from "../types/notification";

export const getMyNotifications = async (): Promise<NotificationListResponse> => {
  const response = await notificationApi.get<NotificationListResponse>(
    API_ROUTES.NOTIFICATIONS.GET_ALL
  );

  return response.data;
};

export const getUnreadNotificationCount = async (): Promise<UnreadCountResponse> => {
  const response = await notificationApi.get<UnreadCountResponse>(
    API_ROUTES.NOTIFICATIONS.GET_UNREAD_COUNT
  );

  return response.data;
};

export const markNotificationAsRead = async (
  id: string
): Promise<{ success: boolean; message: string }> => {
  const response = await notificationApi.patch(
    API_ROUTES.NOTIFICATIONS.MARK_AS_READ(id)
  );

  return response.data;
};
