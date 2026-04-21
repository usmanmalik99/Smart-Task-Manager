package com.usman.userservice.controller;

import com.usman.userservice.dto.UserSummary;
import com.usman.userservice.service.InternalApiKeyValidator;
import com.usman.userservice.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/internal/users")
@RequiredArgsConstructor
public class InternalUserController {
    private static final String HEADER_NAME = "X-INTERNAL-API-KEY";
    private final UserService userService;
    private final InternalApiKeyValidator internalApiKeyValidator;

    @GetMapping("/{id}")
    public UserSummary getUserById(@PathVariable Long id,
                                   @RequestHeader(name = HEADER_NAME, required = false) String apiKey) {
        internalApiKeyValidator.validate(apiKey);
        return UserSummary.from(userService.getUserById(id));
    }

    @GetMapping("/lookup")
    public UserSummary getUserByEmailOrName(@RequestParam String query,
                                            @RequestHeader(name = HEADER_NAME, required = false) String apiKey) {
        internalApiKeyValidator.validate(apiKey);
        return UserSummary.from(userService.findByEmailOrName(query));
    }
}
