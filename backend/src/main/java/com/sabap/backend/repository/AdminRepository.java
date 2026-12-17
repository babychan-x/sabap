package com.sabap.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.sabap.backend.entity.Admin;

public interface AdminRepository extends JpaRepository<Admin, Integer> {

    Optional<Admin> findByEmail(String email);

    boolean existsByEmail(String email);

    /** 管理者を、同時に操作されても壊れないように、その行に鍵をかけて読む（SELECT … FOR UPDATE。12/17）。
     * 鍵は @Transactional の処理が終わるまで持つ。ほかの人が同じ行を鍵付きで読もうとすると、終わるまで待つ（2人の管理責任者が同時に無効化しても、2回目は「もう無効」になるように） */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Admin a where a.email = :email")
    Optional<Admin> findByEmailForUpdate(@Param("email") String email);
}
