package com.sabap.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.PostImage;

public interface PostImageRepository extends JpaRepository<PostImage, Integer> {

    List<PostImage> findByPostIdOrderByImageNumberAsc(Integer postId);

    // 12/14 追加: いくつかの投稿の写真を、1回でまとめて取る（一覧で、投稿1件ごとに DB に聞かないようにするため）
    List<PostImage> findByPostIdInOrderByImageNumberAsc(Collection<Integer> postIds);
}