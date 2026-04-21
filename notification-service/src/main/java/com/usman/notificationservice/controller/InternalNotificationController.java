package com.usman.notificationservice.controller;

import com.usman.notificationservice.dto.NotificationRequest;
import com.usman.notificationservice.dto.NotificationResponse;
import com.usman.notificationservice.service.InternalApiKeyValidator;
import com.usman.notificationservice.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/internal/notifications")
@RequiredArgsConstructor
public class InternalNotificationController {
    private static final String HEADER_NAME = "X-INTERNAL-API-KEY";
    private final NotificationService notificationService;
    private final InternalApiKeyValidator internalApiKeyValidator;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NotificationResponse createNotification(
            @RequestHeader(name = HEADER_NAME, required = false) String apiKey,
            @Valid @RequestBody NotificationRequest request) {
        internalApiKeyValidator.validate(apiKey);
        return NotificationResponse.from(notificationService.createNotification(request));
    }
}
