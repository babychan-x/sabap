package com.sabap.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.sabap.backend.entity.EmailVerification;

public interface EmailVerificationRepository
        extends JpaRepository<EmailVerification, Integer> {

    Optional<EmailVerification> findByTokenHash(String tokenHash);

    List<EmailVerification> findByEmailAndPurposeOrderBySentAtDesc(
            String email, String purpose);

    /** このリンクのあとに、同じアドレス・同じ目的で新しいリンクを発行したか（したなら古いリンクは無効） */
    boolean existsByEmailAndPurposeAndVerificationIdGreaterThan(
            String email, String purpose, Integer verificationId);

    /** リンクを、同時に操作されても壊れないように、その行に鍵をかけて読む（SELECT … FOR UPDATE。12/17）。
     * 鍵は @Transactional の処理が終わるまで持つ。ほかの人が同じ行を鍵付きで読もうとすると、終わるまで待つ（登録・再設定のボタンが2回押されても、1回だけ使われるように） */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from EmailVerification v where v.tokenHash = :tokenHash")
    Optional<EmailVerification> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);
}
