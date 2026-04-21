# Smart Task Manager Microservices

## Services
- discovery-server: Eureka registry on port 8761
- api-gateway: single entry point on port 8080
- user-service: manages users on port 8081
- task-service: manages tasks on port 8082
- notification-service: stores notifications on port 8083

## Flow
1. Create a user in user-service.
2. Create a task in task-service with a valid `userId`.
3. task-service calls user-service to validate the user.
4. task-service calls notification-service to save a task event notification.
5. Access all services through the API gateway.
