package com.ticket_dashboard.portal_api.security.rls;

import com.ticket_dashboard.portal_api.security.AppUserPrincipal;
import jakarta.persistence.EntityManager;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Responsible for configuring the database transaction's security context.
 */
@Component
public class DatabaseSecurityContext {

    // Entity Manager is JPA's primary interface for interacting with the
    // persistence context and performing database operations.
    private final EntityManager entityManager;

    public DatabaseSecurityContext(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    private AppUserPrincipal getAuthenticatedPrincipal() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof AppUserPrincipal principal)) {
            throw new AccessDeniedException("Authenticated application user required");
        }

        return principal;
    }

    private String getApplicationRole(AppUserPrincipal principal) {
        return principal.getAuthorities().stream()
                // convert authorities to strings
                .map(GrantedAuthority::getAuthority)
                // retain only recognised roles
                .filter(authority ->
                        authority.equals("ROLE_INTERNAL")
                                || authority.equals("ROLE_EXTERNAL"))
                //remove ROLE_ prefix so postgres can recognise
                .map(authority -> authority.substring("ROLE_".length()))
                // we only assign 1 role per user so can use this to retrieve
                .findFirst()
                .orElseThrow(() ->
                        new AccessDeniedException("Invalid application role"));
    }

    // Defines how a method behaves when it is called with or without an existing transaction
    // Mandatory throws exception if no existing transaction/verifies there is an existing transaction
    @Transactional(propagation = Propagation.MANDATORY)
    public void establishIdentity() {

            AppUserPrincipal principal = getAuthenticatedPrincipal();

            String userId = principal.getId().toString();
            String userRole = getApplicationRole(principal);

            // createNativeQuery executes raw SQL
            entityManager.createNativeQuery(
                            "SELECT set_config('app.user_id', :userId, true)")
                    // binds java value to this sql parameter
                    .setParameter("userId", userId)
                    // execute the query and retrieves its single result.
                    .getSingleResult();

            entityManager.createNativeQuery(
                            "SELECT set_config('app.user_role', :userRole, true)")
                    .setParameter("userRole", userRole)
                    .getSingleResult();
        }



}