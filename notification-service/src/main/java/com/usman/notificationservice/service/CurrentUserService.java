package com.usman.notificationservice.service;

import com.usman.notificationservice.security.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CurrentUserService {
    public AuthenticatedUser current() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof AuthenticatedUser user) return user;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User is not authenticated");
    }
}
