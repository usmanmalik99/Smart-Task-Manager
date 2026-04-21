package com.usman.userservice.dto;

public record AuthResponse(
        String message,
        String accessToken,
        String refreshToken,
        UserResponse user,
        boolean requiresVerification,
        String demoCode) {
}
