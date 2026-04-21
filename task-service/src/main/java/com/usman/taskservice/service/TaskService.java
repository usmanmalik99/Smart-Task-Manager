package com.usman.taskservice.service;

import com.usman.taskservice.client.NotificationClient;
import com.usman.taskservice.client.UserClient;
import com.usman.taskservice.dto.CreateTaskRequest;
import com.usman.taskservice.dto.NotificationRequest;
import com.usman.taskservice.dto.TaskResponse;
import com.usman.taskservice.dto.UserSummary;
import com.usman.taskservice.dto.UpdateTaskRequest;
import com.usman.taskservice.entity.Project;
import com.usman.taskservice.entity.ProjectMember;
import com.usman.taskservice.entity.ProjectRole;
import com.usman.taskservice.entity.Task;
import com.usman.taskservice.entity.TaskStatus;
import com.usman.taskservice.repository.ProjectRepository;
import com.usman.taskservice.repository.TaskRepository;
import com.usman.taskservice.security.AuthenticatedUser;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import java.util.Objects;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class TaskService {
    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final ProjectService projectService;
    private final NotificationClient notificationClient;
    private final UserClient userClient;

    public List<Task> getAllTasks(AuthenticatedUser currentUser, Long userId, Long projectId) {
        if (projectId != null) {
            projectService.ensureProjectMember(projectId, currentUser);
            List<Task> projectTasks = taskRepository.findByProjectId(projectId);
            if (userId != null && !currentUser.isAdmin()) {
                return projectTasks.stream().filter(task -> userId.equals(task.getUserId())).toList();
            }
            return projectTasks;
        }
        if (currentUser.isAdmin()) {
            return userId == null ? taskRepository.findAll() : taskRepository.findByUserId(userId);
        }
        List<Long> projectIds = projectService.getVisibleProjects(currentUser).stream().map(project -> project.id()).toList();
        List<Task> visibleTasks = projectIds.isEmpty() ? List.of() : taskRepository.findByProjectIdIn(projectIds);
        if (userId != null) {
            return visibleTasks.stream().filter(task -> userId.equals(task.getUserId())).toList();
        }
        return visibleTasks;
    }

    public Task getTaskById(Long id, AuthenticatedUser currentUser) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Task not found with id: " + id));
        projectService.ensureProjectMember(task.getProjectId(), currentUser);
        return task;
    }

    public Task createTask(CreateTaskRequest request, AuthenticatedUser currentUser) {
        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new EntityNotFoundException("Project not found with id: " + request.projectId()));
        ProjectMember member = projectService.ensureProjectMember(project.getId(), currentUser);
        if (!currentUser.isAdmin() && member.getRole() == ProjectRole.VIEWER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot create tasks");
        }
        ProjectMember assignee = resolveAssignment(project.getId(), request.userId(), currentUser, member);
        Task saved = taskRepository.save(Task.builder()
                .projectId(project.getId())
                .projectName(project.getName())
                .title(request.title().trim())
                .description(cleanText(request.description()))
                .userId(assignee == null ? null : assignee.getUserId())
                .assignedUserName(assignee == null ? null : assignee.getFullName())
                .dueDate(request.dueDate())
                .priority(request.priority())
                .status(request.status())
                .build());
        if (saved.getUserId() != null) {
            safeNotify(saved.getUserId(), "TASK_CREATED",
                    "Task '" + saved.getTitle() + "' has been created in project '" + project.getName() + "'.");
        }
        return saved;
    }

    public Task updateTask(Long id, UpdateTaskRequest request, AuthenticatedUser currentUser) {
        Task task = getTaskById(id, currentUser);
        if (!task.getProjectId().equals(request.projectId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tasks must stay inside their existing project");
        }
        ProjectMember member = projectService.ensureProjectMember(task.getProjectId(), currentUser);
        if (!currentUser.isAdmin() && member.getRole() == ProjectRole.VIEWER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot update tasks");
        }
        ProjectMember assignee = resolveAssignment(task.getProjectId(), request.userId(), currentUser, member);
        task.setTitle(request.title().trim());
        task.setDescription(cleanText(request.description()));
        task.setUserId(assignee == null ? null : assignee.getUserId());
        task.setAssignedUserName(assignee == null ? null : assignee.getFullName());
        task.setDueDate(request.dueDate());
        task.setProjectName(projectRepository.findById(task.getProjectId()).map(Project::getName).orElse(task.getProjectName()));
        if (request.priority() != null) task.setPriority(request.priority());
        if (request.status() != null) task.setStatus(request.status());
        Task saved = taskRepository.save(task);
        if (saved.getUserId() != null) {
            safeNotify(saved.getUserId(), "TASK_UPDATED", "Task '" + saved.getTitle() + "' was updated.");
        }
        return saved;
    }

    public Task updateStatus(Long id, TaskStatus status, AuthenticatedUser currentUser) {
        Task task = getTaskById(id, currentUser);
        ProjectMember member = projectService.ensureProjectMember(task.getProjectId(), currentUser);
        boolean canUpdate = currentUser.isAdmin()
                || member.getRole() != ProjectRole.VIEWER
                || (task.getUserId() != null && task.getUserId().equals(currentUser.id()));
        if (!canUpdate) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not allowed to update this task");
        }
        task.setStatus(status);
        Task saved = taskRepository.save(task);
        if (saved.getUserId() != null) {
            safeNotify(saved.getUserId(), "TASK_STATUS_UPDATED",
                    "Task '" + saved.getTitle() + "' is now " + saved.getStatus());
        }
        return saved;
    }

    public TaskResponse toResponse(Task task) {
        syncTaskSnapshot(task);
        return TaskResponse.from(task);
    }

    private void syncTaskSnapshot(Task task) {
        if (task.getUserId() == null) return;
        try {
            UserSummary latest = userClient.getUserById(task.getUserId());
            if (!Objects.equals(task.getAssignedUserName(), latest.fullName())) {
                task.setAssignedUserName(latest.fullName());
                taskRepository.save(task);
            }
        } catch (Exception ignored) {
        }
    }

    public void deleteTask(Long id, AuthenticatedUser currentUser) {
        Task task = getTaskById(id, currentUser);
        ProjectMember member = projectService.ensureProjectMember(task.getProjectId(), currentUser);
        if (!currentUser.isAdmin() && member.getRole() == ProjectRole.VIEWER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Viewers cannot delete tasks");
        }
        taskRepository.delete(task);
        if (task.getUserId() != null) {
            safeNotify(task.getUserId(), "TASK_DELETED", "Task '" + task.getTitle() + "' was deleted.");
        }
    }

    private ProjectMember resolveAssignment(Long projectId, Long requestedUserId, AuthenticatedUser currentUser, ProjectMember actingMember) {
        if (requestedUserId == null) return null;
        ProjectMember targetMember = projectService.getMembers(projectId, currentUser).stream()
                .filter(item -> requestedUserId.equals(item.userId()))
                .findFirst()
                .map(item -> ProjectMember.builder()
                        .projectId(projectId)
                        .userId(item.userId())
                        .fullName(item.fullName())
                        .email(item.email())
                        .role(ProjectRole.valueOf(item.role()))
                        .build())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee must be a project member"));
        boolean canAssign = currentUser.isAdmin()
                || actingMember.getRole() == ProjectRole.OWNER
                || actingMember.getRole() == ProjectRole.EDITOR
                || requestedUserId.equals(currentUser.id());
        if (!canAssign) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not allowed to assign this task");
        }
        return targetMember;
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
