package com.usman.taskservice.repository;

import com.usman.taskservice.entity.ProjectMember;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {
    List<ProjectMember> findByProjectId(Long projectId);
    List<ProjectMember> findByUserId(Long userId);
    Optional<ProjectMember> findByProjectIdAndUserId(Long projectId, Long userId);
    boolean existsByProjectIdAndUserId(Long projectId, Long userId);
    void deleteByProjectIdAndUserId(Long projectId, Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update ProjectMember pm set pm.fullName = :fullName, pm.email = :email where pm.userId = :userId")
    void updateMemberSnapshot(@org.springframework.data.repository.query.Param("userId") Long userId, @org.springframework.data.repository.query.Param("fullName") String fullName, @org.springframework.data.repository.query.Param("email") String email);
}
