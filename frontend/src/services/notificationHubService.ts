import { HubConnection, HubConnectionBuilder, LogLevel } from "@microsoft/signalr";
import type { Notification } from "../types/notification";

const delay = (ms: number, signal: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
        if (signal.aborted) {
            reject(new DOMException("Connection cancelled.", "AbortError"));
            return;
        }

        const timeout = setTimeout(resolve, ms);

        signal.addEventListener(
            "abort",
            () => {
                clearTimeout(timeout);
                reject(new DOMException("Connection cancelled.", "AbortError"));
            },
            { once: true }
        );
    });

export const createNotificationHubConnection = async (
    accessToken: string,
    onNotification: (notification: Notification) => void,
    signal: AbortSignal,
    onReconnected?: () => void | Promise<void>
): Promise<HubConnection> => {
    const baseUrl = import.meta.env.VITE_NOTIFICATION_API_BASE_URL.replace(/\/$/, "");

    const connection = new HubConnectionBuilder()
        .withUrl(`${baseUrl}/hubs/notifications`, {
            accessTokenFactory: () => accessToken
        })
        .withAutomaticReconnect({
            nextRetryDelayInMilliseconds: retryContext => {
                return Math.min(
                    1000 * Math.pow(2, retryContext.previousRetryCount),
                    30000
                );
            }
        })
        .configureLogging(LogLevel.Information)
        .build();

    connection.on("ReceiveNotification", onNotification);

    connection.onreconnecting(error => {
        console.warn("SignalR reconnecting...", error);
    });

    connection.onreconnected(async connectionId => {
        console.log("SignalR reconnected:", connectionId);

        try {
            await onReconnected?.();
        } catch (error) {
            console.error(
                "Failed to refresh notifications after reconnection:",
                error
            );
        }
    });

    connection.onclose(error => {
        console.warn("SignalR connection closed.", error);
    });

    let attempts = 0;

    while (!signal.aborted) {
        try {
            await connection.start();

            console.log("SignalR connected successfully.");

            return connection;
        } catch (error) {
            if (signal.aborted) break;

            attempts++;

            const retryDelay = Math.min(attempts * 2000, 30000);

            console.warn(
                `SignalR attempt ${attempts} failed. Retrying in ${retryDelay / 1000}s.`,
                error
            );

            try {
                await delay(retryDelay, signal);
            } catch {
                break;
            }
        }
    }

    await connection.stop();

    throw new DOMException("Connection cancelled.", "AbortError");
};
