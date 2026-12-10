package com.sabap.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.LostItemPost;

public interface LostItemPostRepository extends JpaRepository<LostItemPost, Integer> {

    List<LostItemPost> findByIsPublicTrueOrderByCreatedAtDesc();

    List<LostItemPost> findByUserIdOrderByCreatedAtDesc(Integer userId);
}