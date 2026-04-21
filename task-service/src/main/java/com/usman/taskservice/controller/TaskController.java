package com.usman.taskservice.controller;

import com.usman.taskservice.dto.CreateTaskRequest;
import com.usman.taskservice.dto.TaskResponse;
import com.usman.taskservice.dto.UpdateTaskRequest;
import com.usman.taskservice.entity.TaskStatus;
import com.usman.taskservice.security.AuthenticatedUser;
import com.usman.taskservice.service.CurrentUserService;
import com.usman.taskservice.service.TaskService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {
    private final TaskService taskService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<TaskResponse> getAllTasks(@RequestParam(required = false) Long userId, @RequestParam(required = false) Long projectId) {
        AuthenticatedUser currentUser = currentUserService.current();
        return taskService.getAllTasks(currentUser, userId, projectId).stream().map(taskService::toResponse).toList();
    }

    @GetMapping("/{id}")
    public TaskResponse getTaskById(@PathVariable Long id) {
        return taskService.toResponse(taskService.getTaskById(id, currentUserService.current()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse createTask(@Valid @RequestBody CreateTaskRequest request) {
        return taskService.toResponse(taskService.createTask(request, currentUserService.current()));
    }

    @PutMapping("/{id}")
    public TaskResponse updateTask(@PathVariable Long id, @Valid @RequestBody UpdateTaskRequest request) {
        return taskService.toResponse(taskService.updateTask(id, request, currentUserService.current()));
    }

    @PatchMapping("/{id}/status")
    public TaskResponse updateStatus(@PathVariable Long id, @RequestParam TaskStatus status) {
        return taskService.toResponse(taskService.updateStatus(id, status, currentUserService.current()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable Long id) {
        taskService.deleteTask(id, currentUserService.current());
    }

    @GetMapping("/hello")
    public String hello() { return "Task Service is running!"; }
}
