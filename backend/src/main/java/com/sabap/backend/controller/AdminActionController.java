package com.sabap.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.dto.AdminDtos;
import com.sabap.backend.entity.Admin;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.AdminRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.MessageRepository;
import com.sabap.backend.service.AdminApplicationActionService;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.ApiException;

/**
 * 管理者が「データを変える」API（窓口）を、ここに集めた。見るだけの API は Admin〇〇Controller にある。
 *
 *   I-3 承認           POST   /api/admin/applications/{applicationId}/approve
 *   I-4 却下           POST   /api/admin/applications/{applicationId}/reject
 *   K-3 承認の取消     POST   /api/admin/applications/{applicationId}/cancel-approval   { "reason": "mistake" | "identity" }
 *   K-4 受け渡し完了   POST   /api/admin/handovers/{handoverId}/complete
 *   K-5 受け渡し解除   POST   /api/admin/handovers/{handoverId}/release
 *   J-3 メッセージ削除 DELETE /api/admin/messages/{messageId}
 *   M-3 投稿の非表示   POST   /api/admin/items/{postId}/hide
 *   M-4 非表示の解除   POST   /api/admin/items/{postId}/unhide
 *   L-3 管理者の無効化 POST   /api/admin/accounts/deactivate   { "email": "…" }
 *
 * どれも、ログインしていない・無効化された管理者は 401 NOT_LOGGED_IN、対象が無ければ 404 NOT_FOUND。
 * できない操作のエラーの code は、フロント（frontend-admin の api/*.js の仮データ）に合わせた。
 *
 * 12/14 作成。
 */
@RestController
@RequestMapping("/api/admin")
public class AdminActionController {

    private final AdminAuthService adminAuthService;
    private final AdminApplicationActionService actionService;
    private final LostItemPostRepository lostItemPostRepository;
    private final MessageRepository messageRepository;
    private final AdminRepository adminRepository;

    public AdminActionController(AdminAuthService adminAuthService, AdminApplicationActionService actionService,
            LostItemPostRepository lostItemPostRepository, MessageRepository messageRepository,
            AdminRepository adminRepository) {
        this.adminAuthService = adminAuthService;
        this.actionService = actionService;
        this.lostItemPostRepository = lostItemPostRepository;
        this.messageRepository = messageRepository;
        this.adminRepository = adminRepository;
    }

    /** ログイン中の有効な管理者を返す。いなければ 401 NOT_LOGGED_IN */
    private Admin requireAdmin(Integer adminId) {
        return adminAuthService.findActive(adminId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "NOT_LOGGED_IN", "ログインしてください。"));
    }

    /**
     * I-3 承認（D003）。成功 200: { "applicationStatus": "APPROVED" }
     * 承認待ちでない 409 APPLICATION_NOT_PENDING ／ ほかが承認済み・受け渡し済み・処分済み 409 APPROVAL_NOT_ALLOWED
     */
    @PostMapping("/applications/{applicationId}/approve")
    public AdminDtos.ApplicationResult approve(@PathVariable Integer applicationId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin admin = requireAdmin(adminId);
        actionService.approve(admin.getAdminId(), applicationId);
        return new AdminDtos.ApplicationResult(AdminApplicationActionService.APPROVED);
    }

    /** I-4 却下（D005）。成功 200: { "applicationStatus": "REJECTED" } ／ 承認待ちでない 409 APPLICATION_NOT_PENDING */
    @PostMapping("/applications/{applicationId}/reject")
    public AdminDtos.ApplicationResult reject(@PathVariable Integer applicationId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin admin = requireAdmin(adminId);
        actionService.reject(admin.getAdminId(), applicationId);
        return new AdminDtos.ApplicationResult(AdminApplicationActionService.REJECTED);
    }

    /**
     * K-3 承認の取消（D009）。成功 200: { "applicationStatus": "PENDING" か "REJECTED" }
     * 理由が無い・違う 400 CANCEL_REASON_REQUIRED ／ 承認済みでない・受け渡し済み 409 INVALID_HANDOVER_STATE
     */
    @PostMapping("/applications/{applicationId}/cancel-approval")
    public AdminDtos.ApplicationResult cancelApproval(@PathVariable Integer applicationId,
            @RequestBody(required = false) AdminDtos.CancelApprovalRequest body,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin admin = requireAdmin(adminId);
        String status = actionService.cancelApproval(admin.getAdminId(), applicationId,
                body == null ? null : body.reason());
        return new AdminDtos.ApplicationResult(status);
    }

    /** K-4 受け渡し完了（D011）。成功 200: { "status": "done" } ／ 受け渡し前でない 409 INVALID_HANDOVER_STATE */
    @PostMapping("/handovers/{handoverId}/complete")
    public AdminDtos.HandoverResult completeHandover(@PathVariable Integer handoverId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin admin = requireAdmin(adminId);
        actionService.completeHandover(admin.getAdminId(), handoverId);
        return new AdminDtos.HandoverResult(AdminHandoverController.STATUS_DONE);
    }

    /** K-5 受け渡しの解除（D013）。成功 200: { "status": "before" } ／ 受け渡し済みでない 409 INVALID_HANDOVER_STATE */
    @PostMapping("/handovers/{handoverId}/release")
    public AdminDtos.HandoverResult releaseHandover(@PathVariable Integer handoverId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin admin = requireAdmin(adminId);
        actionService.releaseHandover(admin.getAdminId(), handoverId);
        return new AdminDtos.HandoverResult(AdminHandoverController.STATUS_BEFORE);
    }

    /**
     * J-3 感謝メッセージの削除（D007。第3.0版で「非表示」から「削除」に変わった）。成功 204（中身なし）
     * メッセージの行を消す。その通知（notifications）は DB の ON DELETE CASCADE で一緒に消える。
     * lost_item_posts.is_message_sent は true のまま（学生がもう一度送れないようにする）。
     */
    @DeleteMapping("/messages/{messageId}")
    public ResponseEntity<Void> deleteMessage(@PathVariable Integer messageId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        requireAdmin(adminId);
        if (!messageRepository.existsById(messageId)) {
            throw ApiException.notFound("メッセージ");
        }
        messageRepository.deleteById(messageId);
        return ResponseEntity.noContent().build();
    }

    /** M-3 投稿の非表示（D015）。成功 200: { "isHidden": true } ／ もう非表示 409 VISIBILITY_ALREADY_UPDATED */
    @PostMapping("/items/{postId}/hide")
    @Transactional // 12/17: 鍵をかけて読む（setHidden）ため。2人が同時に押しても、2人目は 409
    public AdminDtos.VisibilityResult hide(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        requireAdmin(adminId);
        return setHidden(postId, true);
    }

    /** M-4 非表示の解除（D017）。成功 200: { "isHidden": false } ／ もう公開中 409 VISIBILITY_ALREADY_UPDATED */
    @PostMapping("/items/{postId}/unhide")
    @Transactional // 12/17: 同上
    public AdminDtos.VisibilityResult unhide(@PathVariable Integer postId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        requireAdmin(adminId);
        return setHidden(postId, false);
    }

    /**
     * 【仮】lost_item_posts.admin_id（誰が非表示にしたか、に使う列かは未確認）には、いまは何も入れない。
     */
    private AdminDtos.VisibilityResult setHidden(Integer postId, boolean hidden) {
        // 12/17: 投稿に鍵をかけて読む（同時に押されても、あとの人は前の人の結果を見てから確かめる）
        LostItemPost post = lostItemPostRepository.findByIdForUpdate(postId).orElseThrow(() -> ApiException.notFound("投稿"));
        if (post.isPublic() != hidden) { // 公開中 = 非表示でない。すでにその状態なら、変えられない
            throw new ApiException(HttpStatus.CONFLICT, "VISIBILITY_ALREADY_UPDATED", "すでにその状態になっています。");
        }
        post.setPublic(!hidden);
        lostItemPostRepository.save(post);
        return new AdminDtos.VisibilityResult(hidden);
    }

    /**
     * L-3 管理者アカウントの無効化（G058）。管理責任者（OWNER）だけ。成功 200: { email, adminName, role, isDisabled: true }
     * 管理責任者でない 403 FORBIDDEN ／ 見つからない 404 NOT_FOUND ／
     * 相手が管理責任者 409 TARGET_IS_OWNER ／ もう無効 409 ALREADY_DISABLED
     * 無効にされた管理者は、次に API を呼んだときから 401 になる（ログイン中でも。findActive が見ているため）。
     */
    @PostMapping("/accounts/deactivate")
    @Transactional
    public AdminDtos.Account deactivate(@RequestBody(required = false) AdminDtos.DeactivateRequest body,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        Admin me = requireAdmin(adminId);
        if (!AdminAccountController.ROLE_OWNER.equals(me.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "管理責任者だけが使えます。");
        }
        String email = body == null || body.email() == null ? "" : body.email().trim();
        // 12/17: 鍵をかけて読む（2人の管理責任者が同時に無効化しても、2人目は 409 ALREADY_DISABLED）
        Admin target = adminRepository.findByEmailForUpdate(email).orElseThrow(() -> ApiException.notFound("管理者アカウント"));
        if (AdminAccountController.ROLE_OWNER.equals(target.getRole())) {
            throw new ApiException(HttpStatus.CONFLICT, "TARGET_IS_OWNER", "管理責任者のアカウントは無効にできません。");
        }
        if (!target.isActive()) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_DISABLED", "このアカウントは、すでに無効です。");
        }
        target.setActive(false);
        adminRepository.save(target);
        return new AdminDtos.Account(target.getEmail(), target.getName(), target.getRole(), true);
    }
}
