package com.usman.taskservice.dto;

import com.usman.taskservice.entity.Project;
import java.time.LocalDateTime;
import java.util.List;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        Long ownerUserId,
        String ownerName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        String currentUserRole,
        int totalTasks,
        int completedTasks,
        List<ProjectMemberResponse> members) {

    public static ProjectResponse from(Project project, String currentUserRole, int totalTasks, int completedTasks, List<ProjectMemberResponse> members) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getOwnerUserId(),
                project.getOwnerName(),
                project.getCreatedAt(),
                project.getUpdatedAt(),
                currentUserRole,
                totalTasks,
                completedTasks,
                members);
    }
}
