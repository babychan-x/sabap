package com.sabap.backend.controller;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.concurrent.TimeUnit;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.repository.ApplicationImageRepository;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.PostImageRepository;
import com.sabap.backend.service.AdminAuthService;
import com.sabap.backend.service.ApiException;
import com.sabap.backend.service.ImageStorageService;

/**
 * 写真を渡す窓口（12/17 作成）。画面の &lt;img src="/api/images/posts/12"&gt; などが、ここに写真を取りに来る。
 * URL には写真の番号（DB の ID）だけを出し、本当のファイルの場所は見せない（URL の決まりは service/ImageUrls）。
 *
 * 見てよい人（12/17 決定）:
 *   投稿の写真 /api/images/posts/{postImageId}
 *     ログインしている学生と管理者だけ（12/17 変更。前は誰でも。落とし物一覧と同じく、ログインしていない人には見せない）。
 *     ただし、管理者に非表示にされた投稿の写真は、管理者だけ
 *   申請の写真 /api/images/applications/{applicationImageId}
 *     申請した学生本人と、管理者だけ（個人の持ち物の写真なので）
 * 見てはいけない人には、写真があるかどうかも分からないように、無いときと同じ 404 NOT_FOUND を返す。
 */
@RestController
@RequestMapping("/api/images")
public class ImageController {

    private final PostImageRepository postImageRepository;
    private final ApplicationImageRepository applicationImageRepository;
    private final LostItemPostRepository lostItemPostRepository;
    private final ApplicationRepository applicationRepository;
    private final AdminAuthService adminAuthService;
    private final ImageStorageService imageStorageService;

    public ImageController(PostImageRepository postImageRepository,
            ApplicationImageRepository applicationImageRepository, LostItemPostRepository lostItemPostRepository,
            ApplicationRepository applicationRepository, AdminAuthService adminAuthService,
            ImageStorageService imageStorageService) {
        this.postImageRepository = postImageRepository;
        this.applicationImageRepository = applicationImageRepository;
        this.lostItemPostRepository = lostItemPostRepository;
        this.applicationRepository = applicationRepository;
        this.adminAuthService = adminAuthService;
        this.imageStorageService = imageStorageService;
    }

    /** 投稿の写真 */
    @GetMapping("/posts/{postImageId}")
    public ResponseEntity<Resource> postImage(@PathVariable Integer postImageId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        boolean admin = isAdmin(adminId);
        // ログインしていない人には、写真があるかどうかも分からないように 404（12/17）
        if (userId == null && !admin) {
            throw ApiException.notFound("写真");
        }
        String imagePath = postImageRepository.findById(postImageId)
                .filter(image -> lostItemPostRepository.findById(image.getPostId())
                        .map(post -> post.isPublic() || admin)
                        .orElse(false))
                .map(image -> image.getImagePath())
                .orElseThrow(() -> ApiException.notFound("写真"));
        return send(imagePath);
    }

    /** 申請の写真 */
    @GetMapping("/applications/{applicationImageId}")
    public ResponseEntity<Resource> applicationImage(@PathVariable Integer applicationImageId,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId,
            @SessionAttribute(name = SessionKeys.ADMIN_ID, required = false) Integer adminId) {
        String imagePath = applicationImageRepository.findById(applicationImageId)
                .filter(image -> applicationRepository.findById(image.getApplicationId())
                        .map(a -> (userId != null && userId.equals(a.getUserId())) || isAdmin(adminId))
                        .orElse(false))
                .map(image -> image.getImagePath())
                .orElseThrow(() -> ApiException.notFound("写真"));
        return send(imagePath);
    }

    private boolean isAdmin(Integer adminId) {
        return adminAuthService.findActive(adminId).isPresent();
    }

    /**
     * ファイルを読んで返す。ファイルが無ければ 404。
     * ブラウザに1時間だけ覚えてもらう（private: その人のブラウザだけ。途中のサーバーには覚えさせない）。
     */
    private ResponseEntity<Resource> send(String imagePath) {
        Optional<Path> path = imageStorageService.resolve(imagePath).filter(Files::isRegularFile);
        if (path.isEmpty()) {
            throw ApiException.notFound("写真");
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(ImageStorageService.mediaTypeOf(path.get())))
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                .body(new FileSystemResource(path.get()));
    }
}
