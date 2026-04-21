package com.usman.userservice.service;

import com.usman.userservice.dto.CreateUserRequest;
import com.usman.userservice.dto.UpdateUserRequest;
import com.usman.userservice.entity.User;
import com.usman.userservice.entity.UserRole;
import com.usman.userservice.repository.RefreshTokenRepository;
import com.usman.userservice.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenRepository refreshTokenRepository;

    public List<User> getAllUsers() { return userRepository.findAll(); }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("User not found with id: " + id));
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found with email: " + email));
    }

    public User findByEmailOrName(String query) {
        String normalized = query == null ? "" : query.trim();
        if (normalized.isEmpty()) {
            throw new EntityNotFoundException("User not found for: " + query);
        }
        return userRepository.findByEmailIgnoreCase(normalized)
                .or(() -> userRepository.findFirstByFullNameIgnoreCase(normalized))
                .or(() -> {
                    String emailPrefix = normalized.contains("@") ? normalized.substring(0, normalized.indexOf('@')) : normalized;
                    return userRepository.findFirstByEmailStartingWithIgnoreCase(emailPrefix + "@");
                })
                .orElseThrow(() -> new EntityNotFoundException("User not found for: " + query));
    }

    public User createUser(CreateUserRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new IllegalArgumentException("Email already exists: " + request.email());
        }
        User user = User.builder()
                .fullName(request.fullName())
                .email(request.email().trim().toLowerCase())
                .password(passwordEncoder.encode(request.password()))
                .role(resolveRole(request.role()))
                .verified(request.verified() == null || request.verified())
                .build();
        return userRepository.save(user);
    }

    public User updateOwnProfile(String email, UpdateUserRequest request) {
        User user = getUserByEmail(email);
        user.setFullName(request.fullName());
        return userRepository.save(user);
    }

    public User updateUser(Long id, UpdateUserRequest request) {
        User user = getUserById(id);
        user.setFullName(request.fullName());
        if (request.role() != null && !request.role().isBlank()) {
            user.setRole(resolveRole(request.role()));
        }
        if (request.verified() != null) {
            user.setVerified(request.verified());
        }
        return userRepository.save(user);
    }

    public void deleteUser(Long id) {
        User user = getUserById(id);
        refreshTokenRepository.deleteByUser_Id(user.getId());
        userRepository.delete(user);
    }

    private UserRole resolveRole(String value) {
        try { return UserRole.valueOf(value.trim().toUpperCase()); }
        catch (Exception ex) { throw new IllegalArgumentException("Invalid role. Allowed roles: USER, ADMIN"); }
    }
}
