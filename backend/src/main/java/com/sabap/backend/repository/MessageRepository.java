package com.sabap.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.Message;

public interface MessageRepository
        extends JpaRepository<Message, Integer> {

    List<Message> findByHandoverId(Integer handoverId);

    List<Message> findAllByOrderBySentAtDesc();

    List<Message> findByIsReadFalseOrderBySentAtDesc();
}