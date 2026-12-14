package com.sabap.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Handover;

public interface HandoverRepository
        extends JpaRepository<Handover, Integer> {

    Optional<Handover> findByApplicationId(Integer applicationId);
}