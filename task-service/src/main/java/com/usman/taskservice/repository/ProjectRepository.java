package com.usman.taskservice.repository;

import com.usman.taskservice.entity.Project;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByOwnerUserId(Long ownerUserId);
}
