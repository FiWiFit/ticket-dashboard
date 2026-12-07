package com.ticket_dashboard.portal_api.auth.controller;

import com.ticket_dashboard.portal_api.auth.dto.CurrentUserResponse;
import com.ticket_dashboard.portal_api.auth.dto.RegisterRequest;
import com.ticket_dashboard.portal_api.auth.service.AuthService;
import com.ticket_dashboard.portal_api.security.AppUserPrincipal;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import jakarta.validation.Valid;

@RequestMapping("/api/auth")
@RestController
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * @AuthenticationPrincipal tells Spring Security to retrieve the principal from the current authenticated user's security context and inject it directly into the controller method.
     * getAuthorities() returns their granted authorities
     */
    @GetMapping("/me")
    public CurrentUserResponse getCurrentUser(
            @AuthenticationPrincipal AppUserPrincipal principal) {
        return new CurrentUserResponse(
                principal.getId(),
                principal.getFirstName(),
                principal.getLastName(),
                principal.getUsername(),
                principal.getAuthorities()
                        .stream()
                        .map(GrantedAuthority::getAuthority)
                        .filter(authority -> authority.startsWith("ROLE_"))
                        .toList()
        );
    }

    /**
     * Sign up for a new account
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public void register(
            @Valid @RequestBody RegisterRequest request
    ) {
        authService.register(request);
    }
}
