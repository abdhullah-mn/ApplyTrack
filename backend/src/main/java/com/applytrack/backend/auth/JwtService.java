package com.applytrack.backend.auth;

import com.applytrack.backend.user.User;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey key;
    private final long expirationMs;

    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.expiration-ms:900000}") long expirationMs) {
        try { this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret)); }
        catch (RuntimeException ex) { throw new IllegalArgumentException("JWT_SECRET must be a base64-encoded secret of at least 32 bytes", ex); }
        if (expirationMs < 60_000 || expirationMs > 3_600_000) throw new IllegalArgumentException("JWT expiration must be between 1 minute and 1 hour");
        this.expirationMs = expirationMs;
    }
    public String createToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder().subject(user.getEmail()).issuedAt(Date.from(now)).expiration(Date.from(now.plusMillis(expirationMs))).signWith(key).compact();
    }
    public String subject(String token) { return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject(); }
    public long getExpirationMs() { return expirationMs; }
}
