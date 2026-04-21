package com.usman.taskservice.repository;

import com.usman.taskservice.entity.Task;
import com.usman.taskservice.entity.TaskStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByUserId(Long userId);
    List<Task> findByProjectId(Long projectId);
    List<Task> findByProjectIdIn(List<Long> projectIds);
    List<Task> findByStatus(TaskStatus status);
    int countByProjectId(Long projectId);
    int countByProjectIdAndStatus(Long projectId, TaskStatus status);

    @Modifying
    @Query("update Task t set t.userId = null, t.assignedUserName = null where t.projectId = :projectId and t.userId = :userId")
    void unassignTasksForProjectMember(@Param("projectId") Long projectId, @Param("userId") Long userId);

    @Modifying
    @Query("update Task t set t.assignedUserName = :fullName where t.userId = :userId")
    void updateAssignedUserSnapshot(@Param("userId") Long userId, @Param("fullName") String fullName);
}
