package com.sabap.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.ApplicationImage;

public interface ApplicationImageRepository extends JpaRepository<ApplicationImage, Integer> {

    List<ApplicationImage> findByApplicationIdOrderByImageNumberAsc(Integer applicationId);
}