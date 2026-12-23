# syntax=docker/dockerfile:1
# API image. Build context = repo root (works on Render, Docker Compose, and plain docker build).
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY api/Blueprint.Api/Blueprint.Api.csproj api/Blueprint.Api/
RUN dotnet restore api/Blueprint.Api/Blueprint.Api.csproj

COPY api/Blueprint.Api/. api/Blueprint.Api/
RUN dotnet publish api/Blueprint.Api/Blueprint.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
RUN mkdir -p /data
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Blueprint.Api.dll"]
