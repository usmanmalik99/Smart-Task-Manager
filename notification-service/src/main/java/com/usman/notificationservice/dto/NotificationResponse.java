package com.usman.notificationservice.dto;

import com.usman.notificationservice.entity.Notification;
import java.time.LocalDateTime;

public record NotificationResponse(Long id, Long userId, String type, String message, boolean read, LocalDateTime createdAt) {
    public static NotificationResponse from(Notification notification) {
        return new NotificationResponse(notification.getId(), notification.getUserId(), notification.getType(),
                notification.getMessage(), notification.isRead(), notification.getCreatedAt());
    }
}
