package com.usman.userservice.repository;

import com.usman.userservice.entity.VerificationCode;
import com.usman.userservice.entity.VerificationPurpose;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VerificationCodeRepository extends JpaRepository<VerificationCode, Long> {
    Optional<VerificationCode> findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(
            String email, VerificationPurpose purpose);

    void deleteByEmailIgnoreCaseAndPurpose(String email, VerificationPurpose purpose);
}
