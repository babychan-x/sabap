package com.sabap.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Application;

public interface ApplicationRepository extends JpaRepository<Application, Integer> {

    List<Application> findByUserIdOrderByCreatedAtDesc(Integer userId);

    List<Application> findByPostIdOrderByCreatedAtDesc(Integer postId);

    List<Application> findByApplicationStatusOrderByCreatedAtDesc(String applicationStatus);

    List<Application> findAllByOrderByCreatedAtDesc();

    // 12/14 追加（学生用の API で使う）
    /** ある学生の、ある投稿への申請のうち、いちばん新しいもの（B-2 の myApplicationStatus） */
    Optional<Application> findFirstByUserIdAndPostIdOrderByCreatedAtDesc(Integer userId, Integer postId);

    /** その投稿に申請があるか（G-2 の hasApplication、G-4 の削除できるか） */
    boolean existsByPostId(Integer postId);

    /** いくつかの投稿への申請を、1回でまとめて取る（G-1 の hasApplication） */
    List<Application> findByPostIdIn(Collection<Integer> postIds);
}