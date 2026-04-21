package com.usman.taskservice.dto;

public record NotificationRequest(Long userId, String type, String message) {
}
