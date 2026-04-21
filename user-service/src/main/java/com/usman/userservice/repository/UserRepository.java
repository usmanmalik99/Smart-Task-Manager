package com.usman.userservice.repository;

import com.usman.userservice.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<User> findFirstByFullNameIgnoreCase(String fullName);
    Optional<User> findFirstByEmailStartingWithIgnoreCase(String emailPrefix);
}
