package com.sabap.backend.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.LostItemPost;

public interface LostItemPostRepository extends JpaRepository<LostItemPost, Integer> {

    List<LostItemPost> findByIsPublicTrueOrderByCreatedAtDesc();

    List<LostItemPost> findByUserIdOrderByCreatedAtDesc(Integer userId);

    // 12/14 追加: 公開中（true）か非表示（false）の投稿を、新しい順に（管理者用 M-1）
    List<LostItemPost> findByIsPublicOrderByCreatedAtDesc(boolean isPublic);

    // 12/14 追加: ある日時より前に投稿された投稿（定時バッチで、処分済み・削除の候補を探す）
    List<LostItemPost> findByCreatedAtBefore(LocalDateTime createdAt);
}