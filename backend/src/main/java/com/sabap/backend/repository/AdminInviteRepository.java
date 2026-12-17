package com.sabap.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.sabap.backend.entity.AdminInvite;

public interface AdminInviteRepository
        extends JpaRepository<AdminInvite, Integer> {

    Optional<AdminInvite> findByTokenHash(String tokenHash);

    List<AdminInvite> findByEmailOrderBySentAtDesc(String email);

    List<AdminInvite> findByInviteStatusOrderBySentAtDesc(String inviteStatus);

    /** 招待を、同時に操作されても壊れないように、その行に鍵をかけて読む（SELECT … FOR UPDATE。12/17）。
     * 鍵は @Transactional の処理が終わるまで持つ。ほかの人が同じ行を鍵付きで読もうとすると、終わるまで待つ（登録のボタンが2回押されても、1回だけ使われるように） */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from AdminInvite i where i.tokenHash = :tokenHash")
    Optional<AdminInvite> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);
}
