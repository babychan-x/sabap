package com.sabap.backend.service;

import java.util.List;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.ApplicationImage;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.repository.ApplicationImageRepository;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.LostItemPostRepository;

/**
 * E-3 受け取り申請（G018 → G019 → G020）の係。12/17 作成。
 *
 * 申請できないとき（要件定義書 第4.0版 4.1 受け取り申請機能。フロントの仮データ api/applications.js と同じ）:
 *   受け渡し済み・処分済み・管理者に非表示にされた投稿 → 409 NOT_APPLICABLE
 *   同じ投稿に、自分の「承認待ち」「承認済み」「却下済み」の申請がある → 409 ALREADY_APPLIED（期限切れなら、もう一度申請できる）
 */
@Service
public class StudentApplyService {

    private static final Set<String> BLOCKING_STATUSES = Set.of("PENDING", "APPROVED", "REJECTED");

    private final LostItemPostRepository lostItemPostRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationImageRepository applicationImageRepository;
    private final ImageStorageService imageStorageService;

    public StudentApplyService(LostItemPostRepository lostItemPostRepository,
            ApplicationRepository applicationRepository, ApplicationImageRepository applicationImageRepository,
            ImageStorageService imageStorageService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.applicationRepository = applicationRepository;
        this.applicationImageRepository = applicationImageRepository;
        this.imageStorageService = imageStorageService;
    }

    /**
     * 申請する。落としたときの詳細 1〜200字・落とし物の特徴 1〜400字（どちらも必須）、写真は0〜4枚（任意）。
     * 戻り値: 作った申請
     */
    @Transactional
    public Application apply(Integer userId, Integer postId, String lostDetail, String itemFeatures,
            List<MultipartFile> images) {
        // 12/17: 投稿に鍵をかけて読む（管理者の受け渡し・非表示と同時でも、二重に申請されても壊れないように）
        LostItemPost post = lostItemPostRepository.findByIdForUpdate(postId).orElseThrow(() -> ApiException.notFound("落とし物"));
        if (!post.isPublic() || "RETURNED".equals(post.getItemStatus()) || "DISPOSED".equals(post.getItemStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_APPLICABLE", "この落とし物には申請できません。");
        }
        // 12/18: 投稿した本人は、自分の投稿に受け取り申請できない
        if (userId.equals(post.getUserId())) {
            throw new ApiException(HttpStatus.CONFLICT, "OWN_POST", "自分の投稿には、受け取り申請できません。");
        }
        boolean alreadyApplied = applicationRepository.findByPostIdOrderByCreatedAtDesc(postId).stream()
                .anyMatch(a -> userId.equals(a.getUserId()) && BLOCKING_STATUSES.contains(a.getApplicationStatus()));
        if (alreadyApplied) {
            throw new ApiException(HttpStatus.CONFLICT, "ALREADY_APPLIED", "この落とし物には、もう申請しています。");
        }

        String detail = StudentPostService.trim(lostDetail);
        String features = StudentPostService.trim(itemFeatures);
        if (detail.isEmpty() || detail.length() > 200) {
            throw StudentPostService.invalid("落としたときの詳細は1〜200文字で入力してください。");
        }
        if (features.isEmpty() || features.length() > 400) {
            throw StudentPostService.invalid("落とし物の特徴は1〜400文字で入力してください。");
        }
        List<MultipartFile> files = StudentPostService.nonEmpty(images);
        if (files.size() > ImageStorageService.MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "写真は4枚までにしてください。");
        }

        Application application = new Application();
        application.setUserId(userId);
        application.setPostId(postId);
        application.setLostDetail(detail);
        application.setItemFeatures(features);
        application.setApplicationStatus("PENDING");
        applicationRepository.save(application);

        int number = 1;
        for (String path : imageStorageService.saveAll(files, ImageStorageService.APPLICATIONS)) {
            ApplicationImage image = new ApplicationImage();
            image.setApplicationId(application.getApplicationId());
            image.setImagePath(path);
            image.setImageNumber(number++);
            applicationImageRepository.save(image);
        }
        return application;
    }
}
