package com.usman.taskservice.service;

import com.usman.taskservice.client.NotificationClient;
import com.usman.taskservice.client.UserClient;
import com.usman.taskservice.dto.*;
import com.usman.taskservice.entity.*;
import com.usman.taskservice.repository.ProjectMemberRepository;
import com.usman.taskservice.repository.ProjectRepository;
import com.usman.taskservice.repository.TaskRepository;
import com.usman.taskservice.security.AuthenticatedUser;
import jakarta.persistence.EntityNotFoundException;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final TaskRepository taskRepository;
    private final UserClient userClient;
    private final NotificationClient notificationClient;

    public List<ProjectResponse> getVisibleProjects(AuthenticatedUser currentUser) {
        Set<Long> ids = new LinkedHashSet<>();
        if (currentUser.isAdmin()) {
            projectRepository.findAll().forEach(project -> ids.add(project.getId()));
        } else {
            projectMemberRepository.findByUserId(currentUser.id()).forEach(member -> ids.add(member.getProjectId()));
        }
        return ids.stream()
                .map(projectRepository::findById)
                .flatMap(Optional::stream)
                .map(project -> toResponse(project, currentUser))
                .toList();
    }

    public ProjectResponse getProjectById(Long id, AuthenticatedUser currentUser) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Project not found with id: " + id));
        ensureProjectMember(project.getId(), currentUser);
        return toResponse(project, currentUser);
    }

    public ProjectResponse createProject(CreateProjectRequest request, AuthenticatedUser currentUser) {
        UserSummary owner = loadOwnerSummary(currentUser);
        Project project = projectRepository.save(Project.builder()
                .name(request.name().trim())
                .description(cleanText(request.description()))
                .ownerUserId(owner.id())
                .ownerName(owner.fullName())
                .build());
        projectMemberRepository.save(ProjectMember.builder()
                .projectId(project.getId())
                .userId(owner.id())
                .fullName(owner.fullName())
                .email(owner.email())
                .role(ProjectRole.OWNER)
                .build());
        safeNotify(owner.id(), "PROJECT_CREATED", "Project '" + project.getName() + "' has been created.");
        return toResponse(project, currentUser);
    }

    public ProjectResponse updateProject(Long id, UpdateProjectRequest request, AuthenticatedUser currentUser) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Project not found with id: " + id));
        ensureCanEditProject(id, currentUser);
        project.setName(request.name().trim());
        project.setDescription(cleanText(request.description()));
        return toResponse(projectRepository.save(project), currentUser);
    }

    public ProjectMemberResponse addMember(Long projectId, AddProjectMemberRequest request, AuthenticatedUser currentUser) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new EntityNotFoundException("Project not found with id: " + projectId));
        ensureCanManageMembers(projectId, currentUser);
        UserSummary user;
        try {
            user = userClient.findUserByEmailOrName(request.emailOrUsername().trim());
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User not found. Ask them to sign up first.");
        }
        if (!user.verified()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only verified users can be added to a project");
        }
        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, user.id())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That user is already in the project");
        }
        ProjectRole role = user.id().equals(project.getOwnerUserId()) ? ProjectRole.OWNER : request.role();
        ProjectMember member = projectMemberRepository.save(ProjectMember.builder()
                .projectId(projectId)
                .userId(user.id())
                .fullName(user.fullName())
                .email(user.email())
                .role(role)
                .build());
        safeNotify(user.id(), "PROJECT_MEMBER_ADDED", "You were added to project '" + project.getName() + "' as " + role + ".");
        return ProjectMemberResponse.from(member);
    }

    @Transactional
    public void removeMember(Long projectId, Long memberUserId, AuthenticatedUser currentUser) {
        ProjectMember acting = ensureProjectMember(projectId, currentUser);
        ProjectMember target = projectMemberRepository.findByProjectIdAndUserId(projectId, memberUserId)
                .orElseThrow(() -> new EntityNotFoundException("Project member not found"));
        if (target.getRole() == ProjectRole.OWNER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Owner cannot be removed from the project");
        }
        boolean canRemove = acting.getRole() == ProjectRole.OWNER
                || (acting.getRole() == ProjectRole.EDITOR && target.getRole() == ProjectRole.VIEWER);
        if (!canRemove && !currentUser.isAdmin()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not allowed to remove this member");
        }
        taskRepository.unassignTasksForProjectMember(projectId, memberUserId);
        projectMemberRepository.deleteByProjectIdAndUserId(projectId, memberUserId);
        safeNotify(memberUserId, "PROJECT_MEMBER_REMOVED", "You were removed from a project.");
    }

    public List<ProjectMemberResponse> getMembers(Long projectId, AuthenticatedUser currentUser) {
        ensureProjectMember(projectId, currentUser);
        return projectMemberRepository.findByProjectId(projectId).stream().map(ProjectMemberResponse::from).toList();
    }

    public ProjectMember ensureProjectMember(Long projectId, AuthenticatedUser currentUser) {
        if (currentUser.isAdmin()) {
            return projectMemberRepository.findByProjectId(projectId).stream().findFirst()
                    .orElse(ProjectMember.builder().projectId(projectId).userId(currentUser.id()).role(ProjectRole.OWNER).build());
        }
        return projectMemberRepository.findByProjectIdAndUserId(projectId, currentUser.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not part of this project"));
    }

    public void ensureCanEditProject(Long projectId, AuthenticatedUser currentUser) {
        ProjectMember member = ensureProjectMember(projectId, currentUser);
        if (!currentUser.isAdmin() && member.getRole() == ProjectRole.VIEWER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot edit this project");
        }
    }

    public void ensureCanManageMembers(Long projectId, AuthenticatedUser currentUser) {
        ProjectMember member = ensureProjectMember(projectId, currentUser);
        if (!currentUser.isAdmin() && member.getRole() != ProjectRole.OWNER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only owners can add members");
        }
    }

    public ProjectResponse toResponse(Project project, AuthenticatedUser currentUser) {
        syncProjectOwnerSnapshot(project);
        List<ProjectMemberResponse> members = projectMemberRepository.findByProjectId(project.getId()).stream()
                .map(this::syncProjectMemberSnapshot)
                .map(ProjectMemberResponse::from)
                .toList();
        int totalTasks = taskRepository.countByProjectId(project.getId());
        int completedTasks = taskRepository.countByProjectIdAndStatus(project.getId(), TaskStatus.COMPLETED);
        String currentRole = members.stream()
                .filter(member -> Objects.equals(member.userId(), currentUser.id()))
                .map(ProjectMemberResponse::role)
                .findFirst()
                .orElse(currentUser.isAdmin() ? ProjectRole.OWNER.name() : "VIEWER");
        return ProjectResponse.from(project, currentRole, totalTasks, completedTasks, members);
    }


    private void syncProjectOwnerSnapshot(Project project) {
        if (project.getOwnerUserId() == null) return;
        try {
            UserSummary latestOwner = userClient.getUserById(project.getOwnerUserId());
            boolean changed = !Objects.equals(project.getOwnerName(), latestOwner.fullName());
            if (changed) {
                project.setOwnerName(latestOwner.fullName());
                projectRepository.save(project);
            }
        } catch (Exception ignored) {
        }
    }

    private ProjectMember syncProjectMemberSnapshot(ProjectMember member) {
        if (member.getUserId() == null) return member;
        try {
            UserSummary latest = userClient.getUserById(member.getUserId());
            boolean changed = !Objects.equals(member.getFullName(), latest.fullName()) || !Objects.equals(member.getEmail(), latest.email());
            if (changed) {
                member.setFullName(latest.fullName());
                member.setEmail(latest.email());
                projectMemberRepository.save(member);
            }
            return member;
        } catch (Exception ignored) {
            return member;
        }
    }

    @Transactional
    public void syncUserSnapshots(Long userId, String fullName, String email) {
        if (userId == null) return;
        projectMemberRepository.updateMemberSnapshot(userId, fullName, email);
        taskRepository.updateAssignedUserSnapshot(userId, fullName);
        projectRepository.findAll().stream()
                .filter(project -> Objects.equals(project.getOwnerUserId(), userId) && !Objects.equals(project.getOwnerName(), fullName))
                .forEach(project -> {
                    project.setOwnerName(fullName);
                    projectRepository.save(project);
                });
    }

    private UserSummary loadOwnerSummary(AuthenticatedUser currentUser) {
        try {
            return userClient.getUserById(currentUser.id());
        } catch (Exception ignored) {
            String email = currentUser.email();
            String fallbackName = email != null && email.contains("@") ? email.substring(0, email.indexOf('@')) : "Project Owner";
            return new UserSummary(currentUser.id(), fallbackName, email, currentUser.role(), true);
        }
    }

    private String cleanText(String value) {
        if (value == null) return null;
        String cleaned = value.trim();
        return cleaned.isEmpty() ? null : cleaned;
    }

    private void safeNotify(Long userId, String type, String message) {
        try {
            notificationClient.sendNotification(new NotificationRequest(userId, type, message));
        } catch (Exception ignored) {
        }
    }
}
