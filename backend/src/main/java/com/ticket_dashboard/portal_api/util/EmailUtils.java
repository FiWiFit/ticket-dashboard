package com.ticket_dashboard.portal_api.util;

import java.util.Locale;

public final class EmailUtils {
    private EmailUtils() {
    }

    public static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

}
