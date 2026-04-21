package com.usman.userservice.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateUserRequest(@NotBlank String fullName, String role, Boolean verified) {
}
