package com.usman.taskservice.dto;

import com.usman.taskservice.entity.Task;
import com.usman.taskservice.entity.TaskPriority;
import com.usman.taskservice.entity.TaskStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record TaskResponse(
        Long id,
        String title,
        String description,
        Long projectId,
        String projectName,
        Long userId,
        String assignedUserName,
        LocalDate dueDate,
        TaskPriority priority,
        TaskStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
    public static TaskResponse from(Task task) {
        return new TaskResponse(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getProjectId(),
                task.getProjectName(),
                task.getUserId(),
                task.getAssignedUserName(),
                task.getDueDate(),
                task.getPriority(),
                task.getStatus(),
                task.getCreatedAt(),
                task.getUpdatedAt());
    }
}
