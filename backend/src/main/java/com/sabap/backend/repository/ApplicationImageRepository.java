package com.sabap.backend.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sabap.backend.entity.ApplicationImage;

public interface ApplicationImageRepository extends JpaRepository<ApplicationImage, Integer> {

    List<ApplicationImage> findByApplicationIdOrderByImageNumberAsc(Integer applicationId);

    // 12/17 追加: いくつかの申請の写真を、1回でまとめて取る（投稿を消すときに、写真ファイルも消すため）
    List<ApplicationImage> findByApplicationIdIn(Collection<Integer> applicationIds);
}