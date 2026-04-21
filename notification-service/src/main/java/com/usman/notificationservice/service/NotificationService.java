package com.usman.notificationservice.service;

import com.usman.notificationservice.dto.NotificationRequest;
import com.usman.notificationservice.entity.Notification;
import com.usman.notificationservice.repository.NotificationRepository;
import com.usman.notificationservice.security.AuthenticatedUser;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notificationRepository;

    public List<Notification> getNotifications(AuthenticatedUser currentUser, Long userId) {
        if (currentUser.isAdmin()) {
            return userId != null ? notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                    : notificationRepository.findAll();
        }
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(currentUser.id());
    }

    public Notification getNotification(Long id, AuthenticatedUser currentUser) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Notification not found with id: " + id));
        ensureOwnerOrAdmin(notification, currentUser);
        return notification;
    }

    public Notification createNotification(NotificationRequest request) {
        Notification notification = Notification.builder()
                .userId(request.userId())
                .type(request.type())
                .message(request.message())
                .read(false)
                .build();
        return notificationRepository.save(notification);
    }

    public Notification markAsRead(Long id, AuthenticatedUser currentUser) {
        Notification notification = getNotification(id, currentUser);
        notification.setRead(true);
        return notificationRepository.save(notification);
    }

    public int markAllAsRead(AuthenticatedUser currentUser) {
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(currentUser.id());
        notifications.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(notifications);
        return notifications.size();
    }

    private void ensureOwnerOrAdmin(Notification notification, AuthenticatedUser currentUser) {
        if (!currentUser.isAdmin() && !notification.getUserId().equals(currentUser.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not allowed to access this notification");
        }
    }
}
