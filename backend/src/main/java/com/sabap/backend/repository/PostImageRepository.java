package com.sabap.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.PostImage;

public interface PostImageRepository extends JpaRepository<PostImage, Integer> {

    List<PostImage> findByPostIdOrderByImageNumberAsc(Integer postId);
}