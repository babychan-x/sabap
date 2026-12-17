package com.sabap.backend.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.sabap.backend.entity.LostItemPost;

public interface LostItemPostRepository extends JpaRepository<LostItemPost, Integer> {

    List<LostItemPost> findByIsPublicTrueOrderByCreatedAtDesc();

    List<LostItemPost> findByUserIdOrderByCreatedAtDesc(Integer userId);

    // 12/14 追加: 公開中（true）か非表示（false）の投稿を、新しい順に（管理者用 M-1）
    List<LostItemPost> findByIsPublicOrderByCreatedAtDesc(boolean isPublic);

    // 12/14 追加: ある日時より前に投稿された投稿（定時バッチで、処分済み・削除の候補を探す）
    List<LostItemPost> findByCreatedAtBefore(LocalDateTime createdAt);

    /**
     * 投稿を、同時に操作されても壊れないように、その行に鍵をかけて読む（SELECT … FOR UPDATE。12/17）。
     * 鍵は @Transactional の処理が終わるまで持つ。ほかの人が同じ行を鍵付きで読もうとすると、終わるまで待つ。
     * 申請の承認・却下・受け渡し・非表示・学生の申請・編集・削除は、どれも先にこれで投稿に鍵をかける
     * （同じ落とし物への操作が、1つずつ順番に行われる）
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from LostItemPost p where p.postId = :postId")
    Optional<LostItemPost> findByIdForUpdate(@Param("postId") Integer postId);
}
