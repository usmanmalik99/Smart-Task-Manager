package com.usman.userservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record VerifyCodeRequest(@Email @NotBlank String email, @NotBlank String code) {
}
