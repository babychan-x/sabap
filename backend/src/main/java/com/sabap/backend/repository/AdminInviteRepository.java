package com.sabap.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.AdminInvite;

public interface AdminInviteRepository
        extends JpaRepository<AdminInvite, Integer> {

    Optional<AdminInvite> findByTokenHash(String tokenHash);

    List<AdminInvite> findByEmailOrderBySentAtDesc(String email);

    List<AdminInvite> findByInviteStatusOrderBySentAtDesc(String inviteStatus);
}