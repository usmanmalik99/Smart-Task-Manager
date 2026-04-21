package com.usman.userservice.dto;

import com.usman.userservice.entity.User;

public record UserSummary(Long id, String fullName, String email, String role, boolean verified) {
    public static UserSummary from(User user) {
        return new UserSummary(user.getId(), user.getFullName(), user.getEmail(), user.getRole().name(), user.isVerified());
    }
}
