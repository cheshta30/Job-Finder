package com.jsp.exception;

import java.util.Map;

public class ConflictException extends RuntimeException {
    private final Map<String, Object> extra;

    public ConflictException(String message) { super(message); this.extra = null; }

    public ConflictException(String message, Map<String, Object> extra) {
        super(message);
        this.extra = extra;
    }

    public Map<String, Object> getExtra() { return extra; }
}
