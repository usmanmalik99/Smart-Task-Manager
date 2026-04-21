package com.usman.userservice;

import com.usman.userservice.entity.User;
import com.usman.userservice.entity.UserRole;
import com.usman.userservice.repository.UserRepository;
import java.time.LocalDateTime;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@EnableFeignClients
@SpringBootApplication
public class UserServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(UserServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner seedAdmin(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        return args -> userRepository.findByEmailIgnoreCase("admin@taskmanager.com")
                .orElseGet(() -> userRepository.save(User.builder()
                        .fullName("System Admin")
                        .email("admin@taskmanager.com")
                        .password(passwordEncoder.encode("Admin@123"))
                        .role(UserRole.ADMIN)
                        .verified(true)
                        .createdAt(LocalDateTime.now())
                        .updatedAt(LocalDateTime.now())
                        .build()));
    }
}
