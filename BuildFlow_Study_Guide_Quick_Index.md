# BuildFlow — Study Guide Quick Index

The complete study guide is provided in `BuildFlow_Complete_Technical_Study_Guide.docx`.

## Study order
1. Product overview and architecture
2. Clean Architecture layers and dependency direction
3. Domain model, SQL Server and EF Core migrations
4. JWT authentication, authorization and React AuthContext
5. Project membership and task validation
6. RabbitMQ exchange, routing keys, queue and consumer
7. NotificationService worker and persistence
8. SignalR authentication, user groups and reconnect
9. Frontend REST + real-time notification flow
10. Failure handling, trade-offs and interview questions

## Important accuracy boundary
This guide is based on implementation details and test results discussed during development, not a fresh source-code audit. It explicitly marks unverified details. Verify exact Core routes/DTOs, full entity properties, permission matrix, NotificationService configuration, RabbitMQ durability and task comments against the repository before quoting them as facts.

## End-to-end scenario to practise
User A creates a task and assigns it to User B → Core validates project membership → task is persisted → Core publishes `task.assigned` → RabbitMQ routes it to `notification.events` → NotificationService consumes and stores a notification → SignalR sends `ReceiveNotification` to User B's user-id group → React updates the notification list and unread count.

Then explain the offline case: the notification remains in the Notification database and can be retrieved through REST; SignalR reconnect does not itself replay missed events.
