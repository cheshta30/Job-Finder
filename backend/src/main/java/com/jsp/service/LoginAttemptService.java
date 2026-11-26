package com.jsp.service;

import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_MS = 15 * 60 * 1000L;

    private record AttemptRecord(int count, long windowStart) {}

    private final Map<String, AttemptRecord> attempts = new ConcurrentHashMap<>();

    public void recordFailure(String email) {
        long now = Instant.now().toEpochMilli();
        attempts.compute(email, (k, v) -> {
            if (v == null || now - v.windowStart() > WINDOW_MS) {
                return new AttemptRecord(1, now);
            }
            return new AttemptRecord(v.count() + 1, v.windowStart());
        });
    }

    public boolean isLocked(String email) {
        AttemptRecord record = attempts.get(email);
        if (record == null) return false;
        long now = Instant.now().toEpochMilli();
        if (now - record.windowStart() > WINDOW_MS) {
            attempts.remove(email);
            return false;
        }
        return record.count() >= MAX_ATTEMPTS;
    }

    public void resetAttempts(String email) {
        attempts.remove(email);
    }
}
