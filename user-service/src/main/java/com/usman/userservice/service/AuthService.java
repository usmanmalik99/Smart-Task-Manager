package com.usman.userservice.service;

import com.usman.userservice.dto.ApiMessageResponse;
import com.usman.userservice.dto.AuthResponse;
import com.usman.userservice.dto.ChangePasswordRequest;
import com.usman.userservice.dto.ForgotPasswordRequest;
import com.usman.userservice.dto.LoginRequest;
import com.usman.userservice.dto.RefreshTokenRequest;
import com.usman.userservice.dto.ResendVerificationRequest;
import com.usman.userservice.dto.ResetPasswordRequest;
import com.usman.userservice.dto.SignupRequest;
import com.usman.userservice.dto.UserResponse;
import com.usman.userservice.dto.VerifyCodeRequest;
import com.usman.userservice.entity.RefreshToken;
import com.usman.userservice.entity.User;
import com.usman.userservice.entity.UserRole;
import com.usman.userservice.entity.VerificationCode;
import com.usman.userservice.entity.VerificationPurpose;
import com.usman.userservice.repository.RefreshTokenRepository;
import com.usman.userservice.repository.UserRepository;
import com.usman.userservice.repository.VerificationCodeRepository;
import com.usman.userservice.security.AppUserPrincipal;
import com.usman.userservice.security.JwtService;
import jakarta.persistence.EntityNotFoundException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final UserRepository userRepository;
    private final VerificationCodeRepository verificationCodeRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    @Value("${app.auth.verification-expiration-minutes}")
    private long verificationExpiryMinutes;
    @Value("${app.auth.reset-expiration-minutes}")
    private long resetExpiryMinutes;
    @Value("${app.jwt.refresh-token-expiration-ms}")
    private long refreshTokenExpirationMs;

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        validatePasswordPair(request.password(), request.confirmPassword());
        validateStrongPassword(request.password());
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new IllegalArgumentException("Email is already registered");
        }
        User saved = userRepository.save(User.builder()
                .fullName(request.fullName().trim())
                .email(request.email().trim().toLowerCase())
                .password(passwordEncoder.encode(request.password()))
                .role(UserRole.USER)
                .verified(false)
                .build());
        String code = issueCode(saved.getEmail(), VerificationPurpose.EMAIL_VERIFICATION, verificationExpiryMinutes);
        return new AuthResponse("Signup successful. Verify your account with the code that was generated.",
                null, null, UserResponse.from(saved), true, code);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));
        if (!user.isVerified()) throw new DisabledException("Email is not verified yet. Please verify your account first.");
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(
                request.email().trim().toLowerCase(), request.password()));
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = createRefreshToken(user);
        return new AuthResponse("Login successful", accessToken, refreshToken, UserResponse.from(user), false, null);
    }

    @Transactional
    public ApiMessageResponse verifyEmail(VerifyCodeRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        VerificationCode code = validateCode(request.email(), request.code(), VerificationPurpose.EMAIL_VERIFICATION);
        code.setUsed(true);
        verificationCodeRepository.save(code);
        user.setVerified(true);
        userRepository.save(user);
        return new ApiMessageResponse("Email verified successfully. You can log in now.", null);
    }

    @Transactional
    public ApiMessageResponse resendVerification(ResendVerificationRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        if (user.isVerified()) throw new IllegalArgumentException("Email is already verified");
        String code = issueCode(user.getEmail(), VerificationPurpose.EMAIL_VERIFICATION, verificationExpiryMinutes);
        return new ApiMessageResponse("A new verification code has been generated.", code);
    }

    @Transactional
    public ApiMessageResponse forgotPassword(ForgotPasswordRequest request) {
        return userRepository.findByEmailIgnoreCase(request.email())
                .map(user -> new ApiMessageResponse("Password reset code generated.",
                        issueCode(user.getEmail(), VerificationPurpose.PASSWORD_RESET, resetExpiryMinutes)))
                .orElseGet(() -> new ApiMessageResponse(
                        "If the email exists, a password reset code has been generated.", null));
    }

    @Transactional
    public ApiMessageResponse resetPassword(ResetPasswordRequest request) {
        validatePasswordPair(request.newPassword(), request.confirmPassword());
        validateStrongPassword(request.newPassword());
        VerificationCode code = validateCode(request.email(), request.code(), VerificationPurpose.PASSWORD_RESET);
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        code.setUsed(true);
        verificationCodeRepository.save(code);
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.deleteByUser_Id(user.getId());
        return new ApiMessageResponse("Password has been reset successfully.", null);
    }

    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        RefreshToken existing = refreshTokenRepository.findByToken(request.refreshToken())
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
        if (existing.isRevoked() || existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadCredentialsException("Refresh token has expired or is revoked");
        }
        User user = existing.getUser();
        existing.setRevoked(true);
        refreshTokenRepository.save(existing);
        return new AuthResponse("Token refreshed successfully",
                jwtService.generateAccessToken(user), createRefreshToken(user), UserResponse.from(user), false, null);
    }

    @Transactional
    public ApiMessageResponse logout(RefreshTokenRequest request) {
        refreshTokenRepository.findByToken(request.refreshToken()).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
        return new ApiMessageResponse("Logged out successfully.", null);
    }

    @Transactional
    public ApiMessageResponse changePassword(AppUserPrincipal principal, ChangePasswordRequest request) {
        validatePasswordPair(request.newPassword(), request.confirmPassword());
        validateStrongPassword(request.newPassword());
        User user = userRepository.findByEmailIgnoreCase(principal.getUsername())
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new BadCredentialsException("Current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.deleteByUser_Id(user.getId());
        return new ApiMessageResponse("Password changed successfully. Please log in again.", null);
    }

    private VerificationCode validateCode(String email, String rawCode, VerificationPurpose purpose) {
        VerificationCode code = verificationCodeRepository
                .findTopByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(email, purpose)
                .orElseThrow(() -> new IllegalArgumentException("Verification code not found"));
        if (code.getExpiresAt().isBefore(LocalDateTime.now())) throw new IllegalArgumentException("Verification code has expired");
        if (!code.getCode().equals(rawCode)) throw new IllegalArgumentException("Invalid verification code");
        return code;
    }

    private String issueCode(String email, VerificationPurpose purpose, long expirationMinutes) {
        verificationCodeRepository.deleteByEmailIgnoreCaseAndPurpose(email, purpose);
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        verificationCodeRepository.save(VerificationCode.builder()
                .email(email.trim().toLowerCase())
                .code(code)
                .purpose(purpose)
                .used(false)
                .expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
                .build());
        return code;
    }

    private String createRefreshToken(User user) {
        refreshTokenRepository.deleteByUser_Id(user.getId());
        byte[] bytes = new byte[48];
        RANDOM.nextBytes(bytes);
        String raw = HexFormat.of().formatHex(bytes);
        RefreshToken token = RefreshToken.builder()
                .token(raw)
                .user(user)
                .expiresAt(LocalDateTime.now().plusNanos(refreshTokenExpirationMs * 1_000_000))
                .revoked(false)
                .build();
        return refreshTokenRepository.save(token).getToken();
    }

    private void validatePasswordPair(String password, String confirmPassword) {
        if (!password.equals(confirmPassword)) throw new IllegalArgumentException("Password and confirm password do not match");
    }

    private void validateStrongPassword(String password) {
        boolean ok = password.matches("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$");
        if (!ok) throw new IllegalArgumentException(
                "Password must contain uppercase, lowercase, digit, special character, and be at least 8 characters");
    }
}
