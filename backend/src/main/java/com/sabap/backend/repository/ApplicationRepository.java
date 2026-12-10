package com.sabap.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Application;

public interface ApplicationRepository extends JpaRepository<Application, Integer> {

    List<Application> findByUserIdOrderByCreatedAtDesc(Integer userId);

    List<Application> findByPostIdOrderByCreatedAtDesc(Integer postId);

    List<Application> findByApplicationStatusOrderByCreatedAtDesc(String applicationStatus);

    List<Application> findAllByOrderByCreatedAtDesc();
}