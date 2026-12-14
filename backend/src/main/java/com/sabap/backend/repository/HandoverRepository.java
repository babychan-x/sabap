package com.sabap.backend.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Handover;

public interface HandoverRepository
        extends JpaRepository<Handover, Integer> {

    Optional<Handover> findByApplicationId(Integer applicationId);

    // 12/14 追加: いくつかの申請の受け渡しを、1回でまとめて取る（学生用の申請一覧・メッセージ一覧）
    List<Handover> findByApplicationIdIn(Collection<Integer> applicationIds);
}