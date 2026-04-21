package com.usman.apigateway.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GatewayController {
    @GetMapping("/api/gateway-info")
    public Map<String, Object> info() {
        return Map.of(
                "message", "Smart Task Manager API Gateway is running",
                "routes", new String[]{"/api/auth/**", "/api/users/**", "/api/tasks/**", "/api/notifications/**"},
                "ui", new String[]{"/", "/login", "/signup", "/dashboard", "/tasks", "/notifications", "/profile", "/admin/users"});
    }
}
