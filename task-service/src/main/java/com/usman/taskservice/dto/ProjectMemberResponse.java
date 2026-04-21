package com.usman.taskservice.dto;

import com.usman.taskservice.entity.ProjectMember;
import java.time.LocalDateTime;

public record ProjectMemberResponse(
        Long id,
        Long userId,
        String fullName,
        String email,
        String role,
        LocalDateTime createdAt) {

    public static ProjectMemberResponse from(ProjectMember member) {
        return new ProjectMemberResponse(
                member.getId(),
                member.getUserId(),
                member.getFullName(),
                member.getEmail(),
                member.getRole().name(),
                member.getCreatedAt());
    }
}
