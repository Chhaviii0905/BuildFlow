
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build

WORKDIR /src

# Copy project files first for better layer caching
COPY backend/NotificationService/NotificationService.csproj backend/NotificationService/
COPY backend/Shared/BuildFlow.Contracts/BuildFlow.Contracts.csproj backend/Shared/BuildFlow.Contracts/

# Restore dependencies
RUN dotnet restore backend/NotificationService/NotificationService.csproj

# Copy source code
COPY backend/NotificationService/ backend/NotificationService/
COPY backend/Shared/BuildFlow.Contracts/ backend/Shared/BuildFlow.Contracts/

# Publish application
RUN dotnet publish backend/NotificationService/NotificationService.csproj \
    -c Release \
    -o /app/publish \
    --force

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS final

WORKDIR /app

ENV ASPNETCORE_HTTP_PORTS=8080

COPY --from=build /app/publish .

EXPOSE 8080

ENTRYPOINT ["dotnet", "NotificationService.dll"]
