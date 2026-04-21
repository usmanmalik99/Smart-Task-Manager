package com.usman.frontendservice.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

    @GetMapping({"/", "/index"})
    public String home() { return "index"; }

    @GetMapping("/login")
    public String login() { return "login"; }

    @GetMapping("/signup")
    public String signup() { return "signup"; }

    @GetMapping("/verify-email")
    public String verifyEmail() { return "verify-email"; }

    @GetMapping("/forgot-password")
    public String forgotPassword() { return "forgot-password"; }

    @GetMapping("/reset-password")
    public String resetPassword() { return "reset-password"; }

    @GetMapping({"/dashboard", "/dashboard/"})
    public String dashboard() { return "dashboard"; }

    @GetMapping({"/tasks", "/tasks/"})
    public String tasks() { return "tasks"; }

    @GetMapping({"/notifications", "/notifications/"})
    public String notifications() { return "notifications"; }

    @GetMapping({"/calendar", "/calendar/"})
    public String calendar() { return "calendar"; }

    @GetMapping({"/analytics", "/analytics/"})
    public String analytics() { return "analytics"; }

    @GetMapping({"/team", "/team/"})
    public String team() { return "team"; }

    @GetMapping({"/profile", "/profile/", "/settings", "/settings/"})
    public String profile() { return "profile"; }

    @GetMapping("/admin/users")
    public String adminUsers() { return "admin-users"; }
}
