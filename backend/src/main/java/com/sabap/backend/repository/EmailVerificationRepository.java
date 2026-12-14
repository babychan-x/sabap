package com.sabap.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.EmailVerification;

public interface EmailVerificationRepository
        extends JpaRepository<EmailVerification, Integer> {

    Optional<EmailVerification> findByTokenHash(String tokenHash);

    List<EmailVerification> findByEmailAndPurposeOrderBySentAtDesc(
            String email, String purpose);
}