package com.usman.taskservice.dto;

import com.usman.taskservice.entity.ProjectRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AddProjectMemberRequest(@NotBlank String emailOrUsername, @NotNull ProjectRole role) {
}
