
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0-alpine AS build

WORKDIR /src

# Copy project files first for better Docker layer caching
COPY backend/CoreService/Core.API/Core.API.csproj backend/CoreService/Core.API/
COPY backend/CoreService/Core.Application/Core.Application.csproj backend/CoreService/Core.Application/
COPY backend/CoreService/Core.Domain/Core.Domain.csproj backend/CoreService/Core.Domain/
COPY backend/CoreService/Core.Infrastructure/Core.Infrastructure.csproj backend/CoreService/Core.Infrastructure/
COPY backend/Shared/BuildFlow.Contracts/BuildFlow.Contracts.csproj backend/Shared/BuildFlow.Contracts/

# Restore dependencies
RUN dotnet restore backend/CoreService/Core.API/Core.API.csproj

# Copy source code
COPY backend/CoreService/Core.API/ backend/CoreService/Core.API/
COPY backend/CoreService/Core.Application/ backend/CoreService/Core.Application/
COPY backend/CoreService/Core.Domain/ backend/CoreService/Core.Domain/
COPY backend/CoreService/Core.Infrastructure/ backend/CoreService/Core.Infrastructure/
COPY backend/Shared/BuildFlow.Contracts/ backend/Shared/BuildFlow.Contracts/

# Publish application
RUN dotnet publish backend/CoreService/Core.API/Core.API.csproj \
    -c Release \
    -o /app/publish \
    --force

# Runtime stage — no SDK in the final image
FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine AS final

WORKDIR /app

ENV ASPNETCORE_HTTP_PORTS=8080

COPY --from=build /app/publish .

EXPOSE 8080

ENTRYPOINT ["dotnet", "Core.API.dll"]
