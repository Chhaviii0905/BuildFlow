# BuildFlow 🚀

**A collaborative project and task management platform built with React, ASP.NET Core, and a microservices-oriented architecture.**

BuildFlow is a full-stack project management application designed to help teams organize projects, manage tasks, assign responsibilities, and track progress through a centralized workspace.

The project is being developed with a focus on clean architecture, secure authentication, maintainable code, and asynchronous communication between services.

---

## ✨ Features

### Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Protected frontend routes.
- Role-based access control.

### Project Management
- Create and manage projects.
- View project details and metadata.
- Manage project team members.
- Assign project roles to members.
- Control project access based on membership.

### Task Management
- Create, update, and manage project tasks.
- Assign tasks to project members.
- Set task priorities: Low, Medium, High, and Critical.
- Track task statuses: To Do, In Progress, In Review, and Completed.
- Set task due dates.
- View task assignments and progress.

### Application Architecture
- Clean Architecture in the Core Service.
- Separation of API, Application, Domain, and Infrastructure layers.
- Repository and service-based business logic.
- Standardized API response structure.
- Entity Framework Core for database operations.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI | HTML, CSS, Lucide React |
| Backend | C#, ASP.NET Core Web API (.NET 9) |
| Architecture | Clean Architecture |
| Database | Microsoft SQL Server |
| ORM | Entity Framework Core |
| Authentication | JWT Bearer Authentication |
| Messaging | RabbitMQ (planned integration) |
| Real-time Communication | SignalR (planned integration) |
| Version Control | Git, GitHub |
| Containerization | Docker (planned integration) |

---

## 🏗️ Project Architecture

BuildFlow follows a modular architecture with a Core Service responsible for the primary business operations.

The architecture is designed to support independent services and asynchronous communication as the application evolves.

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
├── docker/
│
├── docs/
│
├── docker-compose.yml
│
└── README.md
```

### Backend – Clean Architecture

**Core.API**
- Handles HTTP requests and responses.
- Exposes REST API endpoints.
- Configures authentication, authorization, and dependency injection.

**Core.Application**
- Contains business logic and application services.
- Defines interfaces, DTOs, and application workflows.

**Core.Domain**
- Contains core entities, enums, and domain models.
- Represents the business rules of the application.

**Core.Infrastructure**
- Implements database access and repositories.
- Handles Entity Framework Core and external infrastructure dependencies.

**NotificationService**

A separate service planned to handle notification processing, message consumption, and real-time updates.

---

## 🔐 Authentication Flow

BuildFlow uses JWT Bearer Authentication to secure API endpoints.

1. A user registers or logs in through the React application.
2. The Core API validates the user's credentials.
3. A JWT is generated and returned to the frontend.
4. The frontend uses the token when making authenticated API requests.
5. The backend validates the token before allowing access to protected resources.

---

## 🗄️ Database

BuildFlow uses Microsoft SQL Server with Entity Framework Core.

The Core Service manages application data such as:

- Users
- Projects
- Project Members
- Tasks
- Comments

Database schema changes are managed through Entity Framework Core migrations.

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
- Git

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd BuildFlow
```

### 2. Configure the Backend

Navigate to the Core Service:

```bash
cd backend/CoreService
```

Configure the SQL Server connection string in the Core API configuration or through .NET User Secrets.

Example User Secrets configuration:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<YOUR_SQL_SERVER_CONNECTION_STRING>" --project Core.API

dotnet user-secrets set "Jwt:Key" "<YOUR_SECURE_JWT_SECRET>" --project Core.API
```

Configure the remaining JWT settings in the application configuration:

- Issuer: `BuildFlow`
- Audience: `BuildFlow.Client`

Do not commit database credentials or JWT secrets to source control.

### 3. Apply Database Migrations

From the CoreService directory, apply the existing Entity Framework Core migrations:

```bash
dotnet ef database update --project Core.Infrastructure --startup-project Core.API
```

### 4. Run the Backend

```bash
dotnet restore
dotnet build
dotnet run --project Core.API
```

The API will start using the configured ASP.NET Core launch settings.

Swagger is available when enabled in the development environment.

### 5. Configure the Frontend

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
```

Replace the placeholder with the actual URL of your running Core API.

### 6. Run the Frontend

```bash
npm run dev
```

Vite will display the local development URL in the terminal.

Open that URL in your browser to access BuildFlow.

---

## 🗺️ Development Roadmap

The following enhancements are part of the planned development:

- [ ] Complete task comments and collaboration workflows.
- [ ] Integrate RabbitMQ for asynchronous inter-service communication.
- [ ] Implement NotificationService as an independent background worker.
- [ ] Publish and consume domain events such as task assignment and status changes.
- [ ] Integrate SignalR for real-time notifications.
- [ ] Add Docker-based service orchestration.
- [ ] Introduce an API Gateway using YARP.
- [ ] Add automated backend and frontend testing.
- [ ] Improve deployment and CI/CD workflows.

---

## 🎯 Project Goals

BuildFlow is being developed to explore and demonstrate practical full-stack engineering concepts, including:

- Building scalable REST APIs using ASP.NET Core.
- Applying Clean Architecture and separation of concerns.
- Implementing secure authentication and authorization.
- Developing reusable and maintainable React components.
- Managing relational data using SQL Server and EF Core.
- Understanding microservices and event-driven architecture.
- Implementing asynchronous messaging and real-time communication.

---

## 👩‍💻 Author

Developed as a hands-on full-stack engineering project using React, TypeScript, C#, and ASP.NET Core.

**BuildFlow — Plan better. Collaborate smarter. Deliver together.**
