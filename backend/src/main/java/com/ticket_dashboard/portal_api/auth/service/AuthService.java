package com.ticket_dashboard.portal_api.auth.service;

import com.ticket_dashboard.portal_api.auth.dto.RegisterRequest;
import com.ticket_dashboard.portal_api.auth.exception.EmailAlreadyRegisteredException;
import com.ticket_dashboard.portal_api.auth.exception.InvalidPasswordException;
import com.ticket_dashboard.portal_api.user.entity.AppUser;
import com.ticket_dashboard.portal_api.user.entity.UserRole;
import com.ticket_dashboard.portal_api.user.repository.AppUserRepository;
import com.ticket_dashboard.portal_api.util.EmailUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.hibernate.exception.ConstraintViolationException;

import java.nio.charset.StandardCharsets;

@Service
public class AuthService {

    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            AppUserRepository appUserRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void register(RegisterRequest request) {

        // Normalise the email by removing whitespace & converting to lowercase
        String email = EmailUtils.normalize(request.email());

        // Make sure email is unique
        if (appUserRepository.findByEmail(email).isPresent()) {
            throw new EmailAlreadyRegisteredException();
        }

        // BCrypt byte-length validation for password
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new InvalidPasswordException("Password exceeds maximum byte length");
        }

        // Hash password
        String passwordHash = passwordEncoder.encode(request.password());

        AppUser user = new AppUser(
                request.firstName().strip(),
                request.lastName().strip(),
                email,
                passwordHash,
                UserRole.EXTERNAL // All sign-ups are internal. Role assignment is server-controlled.
        );

        // saveAndFlush persists the entity and immediately flushes the persistence context
        // whilst STILL IN registration method
        // NB: Flush = execute SQL insert
        // If we don't flush immediately, this method may finish and then on insert we find the email is a duplicate.
        try {
            appUserRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {

            if (isEmailUniqueConstraintViolation(exception)) {
                throw new EmailAlreadyRegisteredException();
            }

            // If an unexpected constraint violation occurs:
            throw exception;
        }
    }

    private boolean isEmailUniqueConstraintViolation(Throwable exception) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause instanceof ConstraintViolationException violation
                    // check whether the violated constraint is specifically our email uniqueness constraint
                    && "uq_app_users_email".equals(violation.getConstraintName())) {
                return true;
            }

            cause = cause.getCause();
        }

        return false;
    }
}