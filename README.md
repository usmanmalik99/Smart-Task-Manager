# Smart Task Manager - Java Microservices with Frontend UI

A complete college portfolio project built with Spring Boot microservices, Eureka discovery, Spring Cloud Gateway, JWT-based authentication, H2 databases, and a frontend UI for login, signup, dashboard, task management, notifications, profile settings, and admin user management.

This project is designed to demonstrate understanding of microservices architecture, backend development, and full-stack integration in a real-world style application.

## What is included
- **frontend-service** - Thymeleaf UI served through the gateway for homepage, login, signup, verification, reset password, dashboard, tasks, notifications, profile, and admin user pages
- **discovery-server** - Eureka service registry
- **api-gateway** - single entry point and frontend router
- **user-service** - signup, login, JWT auth, refresh tokens, verification codes, password reset, profile management, admin user management
- **task-service** - secured task CRUD, assignment, and status updates
- **notification-service** - secured notification inbox with read/unread support

## Default admin
- Email: `admin@taskmanager.com`
- Password: `Admin@123`

## Local URLs
- Frontend UI through gateway: `http://localhost:8080`
- Eureka dashboard: `http://localhost:8761`
- Direct frontend service (optional): `http://localhost:3000`

## One-time setup
```bash
chmod +x */mvnw scripts/*.sh
./scripts/install-all.sh
```

## Start everything
```bash
./scripts/start-all.sh
```

## Stop everything
```bash
./scripts/stop-all.sh
```

## Smoke test backend
```bash
./scripts/smoke-test.sh
```

## Normal user flow
1. Open `http://localhost:8080`
2. Click **Sign up** or **Login**
3. After signup, use the displayed verification code on the **Verify email** page
4. Log in and use the dashboard, task board, notifications page, and profile page

## Admin flow
Log in with the seeded admin account and open **Admin** from the navbar to manage users and assign tasks.

## Useful API examples through gateway
### Signup
```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Muhammad Usman","email":"usman@example.com","password":"Usman@123","confirmPassword":"Usman@123"}'
```

### Verify email
```bash
curl -X POST http://localhost:8080/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"email":"usman@example.com","code":"<demoCode>"}'
```

### Login
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"usman@example.com","password":"Usman@123"}'
```

### Create task
```bash
curl -X POST http://localhost:8080/api/tasks \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Finish microservices project","description":"Build all services","priority":"HIGH"}'
```


## Demo verification flow
For portfolio/demo simplicity, signup returns a verification code in the UI instead of sending an email.
This keeps the project easy to run locally and easy to review from GitHub without extra mail service setup.

## Public UI behavior
- New signups are created as `USER`
- Admin-only links stay hidden unless an admin is actually logged in
- Verification uses the code shown after signup

## Portfolio-safe demo verification
Signup returns a verification code in the UI for demo purposes, so reviewers can test the project without email setup.
