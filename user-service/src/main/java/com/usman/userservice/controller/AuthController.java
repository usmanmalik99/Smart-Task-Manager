package com.usman.userservice.controller;

import com.usman.userservice.dto.ApiMessageResponse;
import com.usman.userservice.dto.AuthResponse;
import com.usman.userservice.dto.ChangePasswordRequest;
import com.usman.userservice.dto.ForgotPasswordRequest;
import com.usman.userservice.dto.LoginRequest;
import com.usman.userservice.dto.RefreshTokenRequest;
import com.usman.userservice.dto.ResendVerificationRequest;
import com.usman.userservice.dto.ResetPasswordRequest;
import com.usman.userservice.dto.SignupRequest;
import com.usman.userservice.dto.VerifyCodeRequest;
import com.usman.userservice.security.AppUserPrincipal;
import com.usman.userservice.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signup(@Valid @RequestBody SignupRequest request) { return authService.signup(request); }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) { return authService.login(request); }

    @PostMapping("/verify-email")
    public ApiMessageResponse verifyEmail(@Valid @RequestBody VerifyCodeRequest request) { return authService.verifyEmail(request); }

    @PostMapping("/resend-verification")
    public ApiMessageResponse resendVerification(@Valid @RequestBody ResendVerificationRequest request) {
        return authService.resendVerification(request);
    }

    @PostMapping("/forgot-password")
    public ApiMessageResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return authService.forgotPassword(request);
    }

    @PostMapping("/reset-password")
    public ApiMessageResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshTokenRequest request) { return authService.refreshToken(request); }

    @PostMapping("/logout")
    public ApiMessageResponse logout(@Valid @RequestBody RefreshTokenRequest request) { return authService.logout(request); }

    @PostMapping("/change-password")
    public ApiMessageResponse changePassword(@AuthenticationPrincipal AppUserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        return authService.changePassword(principal, request);
    }
}
