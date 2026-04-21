package com.usman.notificationservice.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.function.Function;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final SecretKey signingKey;
    public JwtService(@Value("${app.jwt.secret}") String secret) {
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
    }
    public AuthenticatedUser parse(String token) {
        Claims claims = extractAllClaims(token);
        Object rawId = claims.get("userId");
        Long userId = rawId instanceof Integer i ? i.longValue() : ((Number) rawId).longValue();
        return new AuthenticatedUser(userId, claims.getSubject(), claims.get("role", String.class));
    }
    public boolean isTokenValid(String token) {
        return extractClaim(token, Claims::getExpiration).after(new java.util.Date());
    }
    private Claims extractAllClaims(String token) {
        return Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token).getPayload();
    }
    private <T> T extractClaim(String token, Function<Claims, T> resolver) {
        return resolver.apply(extractAllClaims(token));
    }
}
