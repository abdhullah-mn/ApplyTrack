package com.applytrack.backend.auth;

import com.applytrack.backend.user.User;
import com.applytrack.backend.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final CurrentUserService currentUser;
    public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, CurrentUserService currentUser)
     { this.users = users;
       this.encoder = encoder;
       this.jwt = jwt;
       this.currentUser = currentUser;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmail(email))
             throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        User user = users.save(new User(request.name().trim(), email, encoder.encode(request.password())));
        return response(user);
    }
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmail(request.email().trim().toLowerCase())
            .filter(found -> encoder.matches(request.password(), found.getPasswordHash()))
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect"));
        return response(user);
    }
    @Transactional(readOnly = true)
    public UserResponse currentUser(Authentication authentication) {
        return UserResponse.from(currentUser.requireUser(authentication));
    }
    private AuthResponse response(User user) { return new AuthResponse(jwt.createToken(user), "Bearer", jwt.getExpirationMs() / 1000, UserResponse.from(user)); }
}
