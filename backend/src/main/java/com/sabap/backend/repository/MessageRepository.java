package com.sabap.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Message;

public interface MessageRepository
        extends JpaRepository<Message, Integer> {

    List<Message> findByHandoverId(Integer handoverId);

    List<Message> findAllByOrderBySentAtDesc();

    List<Message> findByIsReadFalseOrderBySentAtDesc();

    // 12/14 追加: いくつかの受け渡しのメッセージを、1回でまとめて取る（学生用のメッセージ一覧）
    List<Message> findByHandoverIdInOrderBySentAtDesc(Collection<Integer> handoverIds);
}