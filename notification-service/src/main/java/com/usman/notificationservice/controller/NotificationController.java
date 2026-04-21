package com.usman.notificationservice.controller;

import com.usman.notificationservice.dto.NotificationResponse;
import com.usman.notificationservice.security.AuthenticatedUser;
import com.usman.notificationservice.service.CurrentUserService;
import com.usman.notificationservice.service.NotificationService;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<NotificationResponse> getNotifications(@RequestParam(required = false) Long userId) {
        AuthenticatedUser currentUser = currentUserService.current();
        return notificationService.getNotifications(currentUser, userId).stream().map(NotificationResponse::from).toList();
    }

    @GetMapping("/{id}")
    public NotificationResponse getNotification(@PathVariable Long id) {
        return NotificationResponse.from(notificationService.getNotification(id, currentUserService.current()));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse markRead(@PathVariable Long id) {
        return NotificationResponse.from(notificationService.markAsRead(id, currentUserService.current()));
    }

    @PatchMapping("/read-all")
    public Map<String, Object> markAllRead() {
        int count = notificationService.markAllAsRead(currentUserService.current());
        return Map.of("message", "Notifications marked as read", "count", count);
    }

    @GetMapping("/hello")
    public String hello() { return "Notification Service is running!"; }
}
