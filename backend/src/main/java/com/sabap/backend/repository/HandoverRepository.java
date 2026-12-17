package com.sabap.backend.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.sabap.backend.entity.Handover;

public interface HandoverRepository
        extends JpaRepository<Handover, Integer> {

    Optional<Handover> findByApplicationId(Integer applicationId);

    // 12/14 追加: いくつかの申請の受け渡しを、1回でまとめて取る（学生用の申請一覧・メッセージ一覧）
    List<Handover> findByApplicationIdIn(Collection<Integer> applicationIds);

    // 12/14 追加: まだ受け渡していなくて、受け取り期限がある日時より前の受け渡し（定時バッチで、期限切れを探す）
    List<Handover> findByHandedOverAtIsNullAndPickupEndAtBefore(LocalDateTime pickupEndAt);

    /** 受け渡しの申請IDだけを取る（受け渡しそのものは読み込まない。先に投稿に鍵をかけるために使う。12/17） */
    @Query("select h.applicationId from Handover h where h.handoverId = :handoverId")
    Optional<Integer> findApplicationIdById(@Param("handoverId") Integer handoverId);
}
