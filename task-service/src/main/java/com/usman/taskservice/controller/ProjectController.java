package com.usman.taskservice.controller;

import com.usman.taskservice.dto.*;
import com.usman.taskservice.security.AuthenticatedUser;
import com.usman.taskservice.service.CurrentUserService;
import com.usman.taskservice.service.ProjectService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {
    private final ProjectService projectService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<ProjectResponse> getProjects() {
        return projectService.getVisibleProjects(currentUserService.current());
    }

    @GetMapping("/{id}")
    public ProjectResponse getProject(@PathVariable Long id) {
        return projectService.getProjectById(id, currentUserService.current());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse createProject(@Valid @RequestBody CreateProjectRequest request) {
        return projectService.createProject(request, currentUserService.current());
    }

    @PutMapping("/{id}")
    public ProjectResponse updateProject(@PathVariable Long id, @Valid @RequestBody UpdateProjectRequest request) {
        return projectService.updateProject(id, request, currentUserService.current());
    }

    @GetMapping("/{id}/members")
    public List<ProjectMemberResponse> getMembers(@PathVariable Long id) {
        return projectService.getMembers(id, currentUserService.current());
    }

    @PostMapping("/{id}/members")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectMemberResponse addMember(@PathVariable Long id, @Valid @RequestBody AddProjectMemberRequest request) {
        return projectService.addMember(id, request, currentUserService.current());
    }

    @DeleteMapping("/{id}/members/{memberUserId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable Long id, @PathVariable Long memberUserId) {
        projectService.removeMember(id, memberUserId, currentUserService.current());
    }
}
