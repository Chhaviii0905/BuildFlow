# BuildFlow 🚀

**A collaborative project and task management platform built with React, TypeScript, ASP.NET Core 10, and a microservices-oriented architecture.**

BuildFlow is a full-stack project management application designed to help teams organize projects, manage tasks, assign responsibilities, collaborate through comments, and track progress from a centralized workspace.

The application combines a React frontend with two independently running ASP.NET Core services. RabbitMQ enables asynchronous communication between services, while SignalR delivers real-time notifications to users.

The project demonstrates practical implementation of Clean Architecture, JWT authentication, refresh-token rotation, role-based authorization, database separation, asynchronous messaging, and real-time communication.

---

## ✨ Features

### Authentication & Authorization
- User registration and login.
- JWT-based access-token authentication.
- Short-lived access tokens.
- Refresh tokens with rotation and server-side hashed storage.
- HttpOnly refresh-token cookies.
- Refresh-token revocation on logout.
- Refresh-token reuse detection and token-family revocation.
- Protected frontend routes.
- Automatic access-token refresh through Axios interceptors.
- Authenticated API requests.
- Project-level role-based access control.

### Project Management
- Create and manage projects.
- View project details and metadata.
- Manage project team members.
- Add team members using their email addresses.
- Assign project roles.
- Control access based on project ownership and membership.
- Track project ownership.

### Task Management
- Create, update, and manage project tasks.
- Assign tasks to project members.
- Set priorities: Low, Medium, High, and Critical.
- Track statuses: To Do, In Progress, In Review, and Completed.
- Set task due dates.
- Filter and search tasks.
- View task assignments and progress.
- Soft-delete tasks instead of immediately removing their records.

### Task Collaboration
- Add comments to tasks.
- Edit existing comments.
- Delete comments.
- Apply authorization rules to comment operations.
- Restrict comment operations according to project roles and comment ownership.

### Real-Time Notification System
- Independent Notification Service.
- RabbitMQ-based asynchronous event communication.
- Publish task assignment and task status-change events.
- Consume events using a .NET background worker.
- Persist notifications in a separate database.
- Deliver real-time notifications through SignalR.
- JWT-authenticated SignalR connections.
- User-specific notification delivery.
- Automatic SignalR reconnection.
- Retrieve stored notifications through REST APIs.
- Display notification history.
- Track unread notification counts.
- Mark notifications as read.

### Application Architecture
- Clean Architecture in the Core Service.
- Separation of API, Application, Domain, and Infrastructure layers.
- Dependency injection and service-based business logic.
- Standardized API response structure.
- Entity Framework Core database operations.
- Independent database ownership for backend services.
- Shared event contracts through `BuildFlow.Contracts`.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI | HTML, CSS, Lucide React |
| Forms & Validation | React Hook Form, Zod |
| API Communication | Axios |
| Backend | C#, ASP.NET Core Web API (.NET 10) |
| Architecture | Clean Architecture |
| ORM | Entity Framework Core 10 |
| Database | Microsoft SQL Server |
| Authentication | JWT Bearer Authentication |
| Refresh Tokens | HttpOnly Cookies, SHA-256 Hashing, Token Rotation |
| Message Broker | RabbitMQ |
| Background Processing | .NET BackgroundService |
| Real-time Communication | SignalR |
| API Documentation | Swagger / OpenAPI |
| Version Control | Git |

---

## 🏗️ Project Architecture

BuildFlow consists of two independently running backend services.

1. **Core Service:** Handles authentication, users, projects, team members, tasks, comments, and core business operations.
2. **Notification Service:** Handles asynchronous event consumption, notification persistence, notification APIs, and real-time notification delivery.

A shared contracts library defines the event models exchanged between services.

### Project Structure

```text
BuildFlow/
│
├── backend/
│   ├── CoreService/
│   │   ├── Core.API/
│   │   ├── Core.Application/
│   │   ├── Core.Domain/
│   │   ├── Core.Infrastructure/
│   │   └── CoreService.sln
│   │
│   ├── NotificationService/
│   │
│   └── BuildFlow.Contracts/
│
├── frontend/
│
├── docs/
│
├── .gitignore
└── README.md
```

### Backend – Clean Architecture

**Core.API**
- Handles incoming HTTP requests and responses.
- Exposes REST API endpoints.
- Configures authentication and authorization.
- Configures middleware, CORS, and dependency injection.
- Provides API documentation through Swagger.

**Core.Application**
- Contains application services and business workflows.
- Defines interfaces, DTOs, and application operations.
- Coordinates business use cases.

**Core.Domain**
- Contains core entities, enums, and domain models.
- Represents business concepts and domain rules.

**Core.Infrastructure**
- Implements database access and external infrastructure dependencies.
- Handles Entity Framework Core and SQL Server operations.
- Implements repository interfaces.
- Integrates with RabbitMQ for event publishing.

**NotificationService**

An independent ASP.NET Core service responsible for notification processing.

Its responsibilities include:
- Consuming task-related events from RabbitMQ.
- Processing messages using a background worker.
- Saving notification records in its own database.
- Exposing REST APIs for notification retrieval and management.
- Managing notification read/unread status.
- Delivering real-time updates through SignalR.

**BuildFlow.Contracts**

A shared library containing event contracts used for communication between the Core Service and Notification Service.

This keeps event structures consistent across both services.

---

## 🔄 Event-Driven Architecture

BuildFlow uses RabbitMQ to enable asynchronous communication between the Core Service and Notification Service.

### Notification Flow

```text
                 React Frontend
                       |
                  HTTP / REST
                       |
                       v
                +--------------+
                |  Core Service |
                +--------------+
                       |
                 Task Events
                       |
                       v
                +--------------+
                |   RabbitMQ   |
                |    Broker    |
                +--------------+
                       |
                 Event Consumer
                       |
                       v
             +--------------------+
             | Notification Worker|
             +--------------------+
                       |
                 Save Notification
                       |
                       v
             +--------------------+
             | Notification DB    |
             +--------------------+
                       |
                 SignalR Push
                       |
                       v
                 React Frontend
                       |
                Notification Bell
```

### Implemented RabbitMQ Events

**`task.assigned`**
- Published when a task is assigned.
- Consumed by the Notification Service.
- Creates a notification for the assigned user.

**`task.status_changed`**
- Published when a task's status changes.
- Consumed by the Notification Service.
- Creates a notification for the assigned user when applicable.

The Core Service publishes events without directly managing notification persistence. The Notification Service processes these events independently.

### RabbitMQ Configuration

- Exchange: `buildflow.events`
- Queue: `notification.events`
- Routing key: `task.assigned`
- Binding pattern: `task.*`

The Notification Service consumes messages through a background worker.

### SignalR Real-Time Communication

SignalR delivers notifications to authenticated users without requiring a page refresh.

Implemented functionality:
- JWT-authenticated SignalR connections.
- User-specific SignalR groups.
- Server-side group assignment based on authenticated user identity.
- Real-time notification delivery.
- Automatic reconnection with retry delays.
- Persistent notification records for later retrieval.

---

## 🔐 Authentication & Refresh-Token Flow

BuildFlow uses JWT Bearer Authentication to secure API endpoints and SignalR connections.

### Access Token Flow

1. A user registers or logs in through the React application.
2. The Core API validates the user's credentials.
3. An access token is generated and returned to the frontend.
4. The frontend stores the authentication response.
5. Axios attaches the access token to authenticated API requests.
6. Backend services validate the token before allowing access to protected resources.

### Refresh Token Flow

BuildFlow implements refresh tokens to maintain authenticated sessions without requiring users to log in whenever their access token expires.

The implemented flow includes:

1. Login generates an access token and a refresh token.
2. The refresh token is sent through an HttpOnly cookie.
3. Only a SHA-256 hash of the refresh token is stored in the database.
4. When the access token expires, the frontend calls the refresh endpoint.
5. The Core API validates and rotates the refresh token.
6. A new access token and refresh token are issued.
7. The previous refresh token is revoked.
8. Logout revokes the associated refresh-token family.

Refresh-token reuse detection is also implemented to revoke a token family when a previously revoked token is reused.

The Notification Service validates JWT authentication for its protected APIs and SignalR hub.

---

## 🗄️ Database Design

BuildFlow uses Microsoft SQL Server with Entity Framework Core.

### Core Service Database

The Core Service owns its application data, including:

- Users
- Projects
- Project Members
- Tasks
- Comments
- Refresh Tokens

### Notification Service Database

The Notification Service maintains its own database containing notification records.

Each notification includes information such as:

- Notification ID
- Task ID
- User ID
- Title
- Message
- Notification type
- Read/unread status
- Creation timestamp

Each service manages its own database through its respective DbContext and database configuration.

Database schema changes are managed through Entity Framework Core migrations.

---

## 🔔 Notification API Endpoints

The Notification Service exposes REST APIs for notification retrieval and management.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` | Retrieve user notifications |
| GET | `/api/notifications/unread-count` | Retrieve unread notification count |
| PATCH | `/api/notifications/{id}/read` | Mark a notification as read |

### SignalR Hub

```text
/hubs/notifications
```

The frontend connects to this hub to receive real-time notification events.

---

## ⚙️ Getting Started

Follow these steps to run BuildFlow locally.

### Prerequisites

Install the following:

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js](https://nodejs.org/)
- npm
- [Microsoft SQL Server](https://www.microsoft.com/en-us/sql-server)
- [SQL Server Management Studio](https://learn.microsoft.com/en-us/ssms/)
- [RabbitMQ](https://www.rabbitmq.com/)
- Git

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd BuildFlow
```

### 2. Configure the Core Service

Navigate to the Core Service directory:

```bash
cd backend/CoreService
```

Configure the SQL Server connection string and JWT signing key using .NET User Secrets.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<YOUR_SQL_SERVER_CONNECTION_STRING>" --project Core.API

dotnet user-secrets set "Jwt:Key" "<YOUR_SECURE_JWT_SECRET>" --project Core.API
```

Configure the remaining JWT settings in the application's configuration:

- Issuer: `BuildFlow`
- Audience: `BuildFlow.Client`

Also configure any required RabbitMQ connection settings using the configuration keys defined in the application.

Do not commit database credentials, JWT secrets, or broker credentials to source control.

### 3. Apply Core Database Migrations

From the CoreService directory:

```bash
dotnet ef database update --project Core.Infrastructure --startup-project Core.API
```

### 4. Run the Core Service

```bash
dotnet restore
dotnet build
dotnet run --project Core.API
```

Swagger is available when enabled in the development environment.

### 5. Configure and Run the Notification Service

Configure the Notification Service with:

- Its own SQL Server connection string.
- JWT validation settings matching the Core Service.
- RabbitMQ connection settings matching your RabbitMQ instance.

Apply its database migrations using the Notification Service's actual startup and migration project configuration.

Run the Notification Service ASP.NET Core application.

### 6. Configure the Frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a local `.env` file:

```env
VITE_API_BASE_URL=<YOUR_CORE_API_BASE_URL>
VITE_NOTIFICATION_API_BASE_URL=<YOUR_NOTIFICATION_API_BASE_URL>
```

Replace both placeholders with the actual URLs of your running backend services.

### 7. Run the Frontend

```bash
npm run dev
```

Vite will display the local development URL in the terminal.

Open that URL in your browser to access BuildFlow.

**Important:** Ensure SQL Server, RabbitMQ, Core Service, and Notification Service are running before testing the complete application and notification workflow.

---

## 🔒 Security Considerations

BuildFlow incorporates several security-related implementation practices:

- Password hashing through ASP.NET Core password-hashing functionality.
- JWT-based authentication.
- Refresh tokens stored as hashes rather than plaintext.
- HttpOnly refresh-token cookies.
- Refresh-token rotation and revocation.
- Project-level role-based authorization.
- Protected API endpoints.
- Authenticated SignalR connections.
- Configuration-based management of sensitive values.

For production deployment:

- Use HTTPS everywhere.
- Set refresh-token cookies with `Secure` and appropriate `SameSite` settings.
- Store secrets in environment variables or a dedicated secret manager.
- Restrict CORS to trusted frontend origins.
- Use secure database credentials and network access restrictions.
- Configure appropriate RabbitMQ authentication and permissions.
- Never expose signing keys, database passwords, or broker credentials in the frontend.

---

## 🗺️ Development Roadmap

### Deployment & Infrastructure
- [ ] Prepare production-specific configuration.
- [ ] Add Dockerfiles for backend services and frontend.
- [ ] Configure Docker Compose for local orchestration.
- [ ] Deploy the application to cloud hosting.
- [ ] Configure HTTPS, production CORS, and secure cookies.
- [ ] Establish a CI/CD workflow.

### Testing & Reliability
- [ ] Add automated backend unit tests.
- [ ] Add backend integration tests.
- [ ] Add React component tests.
- [ ] Add end-to-end authentication and refresh-token tests.
- [ ] Improve event-processing reliability and failure handling.

### Future Enhancements
- [ ] Introduce an API Gateway using YARP.
- [ ] Implement the Outbox Pattern for reliable event publishing.
- [ ] Add stronger message deduplication and idempotent processing.
- [ ] Introduce dead-letter queues for repeatedly failing messages.
- [ ] Add project activity history and audit logs.
- [ ] Add email notifications.
- [ ] Explore Redis caching where appropriate.

---

## 🎯 Project Goals

BuildFlow is a hands-on full-stack engineering project designed to demonstrate practical software development and architectural concepts, including:

- Building REST APIs using ASP.NET Core.
- Applying Clean Architecture and separation of concerns.
- Implementing secure authentication and authorization.
- Designing refresh-token rotation and session management.
- Developing reusable React and TypeScript components.
- Managing relational data using SQL Server and EF Core.
- Designing independently deployable backend services.
- Implementing asynchronous communication using RabbitMQ.
- Building background workers for event processing.
- Implementing real-time communication using SignalR.
- Understanding service boundaries and database-per-service architecture.
- Handling asynchronous processing and service failures.

---

## 👩‍💻 Author

Developed as a hands-on full-stack engineering project using React, TypeScript, C#, ASP.NET Core, SQL Server, RabbitMQ, and SignalR.

**BuildFlow — Plan better. Collaborate smarter. Deliver together.**
