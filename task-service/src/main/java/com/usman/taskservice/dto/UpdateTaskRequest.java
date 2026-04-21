package com.usman.taskservice.dto;

import com.usman.taskservice.entity.TaskPriority;
import com.usman.taskservice.entity.TaskStatus;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record UpdateTaskRequest(
        @NotNull Long projectId,
        @NotBlank String title,
        String description,
        Long userId,
        @FutureOrPresent LocalDate dueDate,
        TaskPriority priority,
        TaskStatus status) {
}
