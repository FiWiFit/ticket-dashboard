package com.ticket_dashboard.portal_api.auth.exception;

public class EmailAlreadyRegisteredException
        extends RuntimeException {

    public EmailAlreadyRegisteredException() {
        super("Email already registered");
    }
}