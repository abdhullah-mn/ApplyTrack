package com.applytrack.backend.auth;

import com.applytrack.backend.user.User;

public record UserResponse(Long id, String name, String email) {
    public static UserResponse from(User user) { return new UserResponse(user.getId(), user.getName(), user.getEmail()); }
}
