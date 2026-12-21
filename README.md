# BuildFlow 🚀

**A collaborative project and task management platform built with React, ASP.NET Core, and a microservices-oriented architecture.**

BuildFlow is a full-stack project management application designed to help teams organize projects, manage tasks, assign responsibilities, and track progress through a centralized workspace.

The application uses React and TypeScript for the frontend, ASP.NET Core for backend business operations, and an event-driven Notification Service powered by RabbitMQ and SignalR.

The project focuses on Clean Architecture, secure authentication, service separation, asynchronous messaging, and real-time communication.

---

## ✨ Features

### Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Protected frontend routes.
- Authenticated API requests.
- Project-level role-based access control.

### Project Management
- Create and manage projects.
- View project details and metadata.
- Manage project team members.
- Assign project roles to members.
- Control project access based on membership.
- Track project ownership.

### Task Management
- Create, update, and manage project tasks.
- Assign tasks to project members.
- Set task priorities: Low, Medium, High, and Critical.
- Track task statuses: To Do, In Progress, In Review, and Completed.
- Set task due dates.
- View task assignments and progress.

### Real-Time Notification System
- Separate Notification Service with its own database.
- RabbitMQ-based asynchronous event communication.
- Publish task assignment and task status change events.
- Consume events through a background worker.
- Persist notifications independently of the Core Service.
- Deliver real-time notifications using SignalR.
- Display notification history in the frontend.
- Track unread notification counts.
- Mark notifications as read.
- Automatically reconnect SignalR when the connection is interrupted.
- Retrieve stored notifications through REST APIs.

### Application Architecture
- Clean Architecture in the Core Service.
- Separation of API, Application, Domain, and Infrastructure layers.
- Service-based business logic.
- Standardized API response structure.
- Entity Framework Core for database operations.
- Independent database ownership for backend services.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI | HTML, CSS, Lucide React |
| Forms & Validation | React Hook Form, Zod |
| API Communication | Axios |
| Backend | C#, ASP.NET Core Web API (.NET 9) |
| Architecture | Clean Architecture |
| ORM | Entity Framework Core |
| Database | Microsoft SQL Server |
| Authentication | JWT Bearer Authentication |
| Message Broker | RabbitMQ |
| Background Processing | .NET BackgroundService |
| Real-time Communication | SignalR |
| API Documentation | Swagger / OpenAPI |
| Version Control | Git, GitHub |
| Containerization | Docker (planned) |

---

## 🏗️ Project Architecture

BuildFlow consists of two independently running backend services.

1. **Core Service** – Responsible for authentication, projects, team members, tasks, and application business logic.
2. **Notification Service** – Responsible for asynchronous event processing, notification persistence, and real-time notification delivery.

### Project Structure

```text
BuildFlow/
│
├── backend/
│   │
│   ├── CoreService/
│   │   ├── Core.API/
│   │   ├── Core.Application/
│   │   ├── Core.Domain/
│   │   ├── Core.Infrastructure/
│   │   └── CoreService.sln
│   │
│   └── NotificationService/
│
├── frontend/
│
├── docker/                 # Planned
├── docs/
├── docker-compose.yml      # Planned
│
└── README.md
```

### Backend – Clean Architecture

**Core.API**
- Handles HTTP requests and responses.
- Exposes REST API endpoints.
- Configures authentication, authorization, middleware, and dependency injection.

**Core.Application**
- Contains application services and business workflows.
- Defines interfaces, DTOs, and application-level operations.

**Core.Domain**
- Contains core entities, enums, and domain models.
- Represents the business concepts and rules.

**Core.Infrastructure**
- Implements database access and external infrastructure dependencies.
- Handles Entity Framework Core and SQL Server operations.
- Implements integrations such as RabbitMQ event publishing.

**NotificationService**

An independent service responsible for processing notifications.

Its responsibilities include:
- Consuming task-related events from RabbitMQ.
- Processing messages using a background worker.
- Saving notification records to its own SQL Server database.
- Exposing REST APIs to retrieve notifications.
- Managing notification read/unread status.
- Delivering real-time updates through SignalR.

---

## 🔄 Event-Driven Architecture

BuildFlow uses RabbitMQ to enable asynchronous communication between the Core Service and Notification Service.

### Notification Flow

```text
                 React Frontend
                       |
                 HTTP / REST APIs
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

The Notification Service processes events independently of the Core Service, allowing notification processing to continue separately from the main application workflow.

### SignalR Real-Time Communication

SignalR delivers notifications to authenticated users without requiring a page refresh.

Implemented functionality:
- JWT-authenticated SignalR connections.
- User-specific SignalR groups.
- Server-side group assignment based on the authenticated user's identity.
- Real-time notification delivery.
- Automatic reconnection with retry delays.
- Persistent notification records for later retrieval.

---

## 🔐 Authentication Flow

BuildFlow uses JWT Bearer Authentication to secure API endpoints and SignalR connections.

1. A user registers or logs in through the React application.
2. The Core API validates the user's credentials.
3. A JWT is generated and returned to the frontend.
4. Authentication information is maintained by the frontend.
5. Axios attaches the access token to authenticated API requests.
6. The backend validates the token before allowing access to protected resources.
7. The Notification Service also validates JWT authentication for its protected APIs and SignalR hub.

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

**SignalR Hub**

```text
/hubs/notifications
```

The frontend connects to this hub to receive real-time notification events.

---

## ⚙️ Getting Started

Follow these steps to run BuildFlow locally.

### Prerequisites

Make sure you have the following installed:

- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Node.js](https://nodejs.org/)
- npm
- [Microsoft SQL Server](https://www.microsoft.com/en-us/sql-server)
- [SQL Server Management Studio](https://learn.microsoft.com/en-us/ssms/)
- [RabbitMQ](https://www.rabbitmq.com/)
- Git

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd BuildFlow
```

### 2. Configure the Core Service

Navigate to the Core Service:

```bash
cd backend/CoreService
```

Configure the SQL Server connection string and JWT secret using .NET User Secrets.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<YOUR_SQL_SERVER_CONNECTION_STRING>" --project Core.API

dotnet user-secrets set "Jwt:Key" "<YOUR_SECURE_JWT_SECRET>" --project Core.API
```

Configure the remaining JWT settings in the application configuration:

- Issuer: `BuildFlow`
- Audience: `BuildFlow.Client`

Do not commit database credentials or JWT secrets to source control.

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

Apply its database migrations if required, then run its ASP.NET Core application.

Use the Notification Service project file as the startup project.

### 6. Configure the Frontend

Open another terminal and navigate to the frontend:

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

**Important:** Ensure SQL Server, RabbitMQ, Core Service, and Notification Service are running before testing the complete notification workflow.

---

## 🗺️ Development Roadmap

The following items represent the remaining development work and potential enhancements.

### Pending
- [ ] Complete and verify task collaboration workflows, including comments.
- [ ] Add automated backend unit and integration tests.
- [ ] Add React component tests.
- [ ] Containerize services using Docker.
- [ ] Configure Docker Compose for the complete application.
- [ ] Improve deployment and CI/CD workflows.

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

BuildFlow is a hands-on full-stack engineering project designed to demonstrate practical software development concepts, including:

- Building REST APIs using ASP.NET Core.
- Applying Clean Architecture and separation of concerns.
- Implementing secure authentication and authorization.
- Developing reusable React and TypeScript components.
- Managing relational data using SQL Server and EF Core.
- Designing independent backend services.
- Implementing asynchronous communication using RabbitMQ.
- Building background workers for event processing.
- Implementing real-time communication using SignalR.
- Understanding service boundaries and database-per-service architecture.
- Handling asynchronous processing and service failures.

---

## 👩‍💻 Author

Developed as a hands-on full-stack engineering project using React, TypeScript, C#, ASP.NET Core, RabbitMQ, and SignalR.

**BuildFlow — Plan better. Collaborate smarter. Deliver together.**
