package com.usman.taskservice.dto;

import jakarta.validation.constraints.NotBlank;

public record UpdateProjectRequest(@NotBlank String name, String description) {
}
