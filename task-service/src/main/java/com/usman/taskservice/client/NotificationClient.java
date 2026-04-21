package com.usman.taskservice.client;

import com.usman.taskservice.config.InternalFeignConfig;
import com.usman.taskservice.dto.NotificationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "notification-service", configuration = InternalFeignConfig.class)
public interface NotificationClient {
    @PostMapping("/api/internal/notifications")
    void sendNotification(@RequestBody NotificationRequest request);
}
