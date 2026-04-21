package com.usman.taskservice.client;

import com.usman.taskservice.config.InternalFeignConfig;
import com.usman.taskservice.dto.UserSummary;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "user-service", configuration = InternalFeignConfig.class)
public interface UserClient {
    @GetMapping("/api/internal/users/{id}")
    UserSummary getUserById(@PathVariable("id") Long id);

    @GetMapping("/api/internal/users/lookup")
    UserSummary findUserByEmailOrName(@RequestParam("query") String query);
}
