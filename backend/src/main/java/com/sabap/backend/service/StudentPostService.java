package com.sabap.backend.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.sabap.backend.entity.Application;
import com.sabap.backend.entity.ApplicationImage;
import com.sabap.backend.entity.LostItemPost;
import com.sabap.backend.entity.PostImage;
import com.sabap.backend.repository.ApplicationImageRepository;
import com.sabap.backend.repository.ApplicationRepository;
import com.sabap.backend.repository.LostItemPostRepository;
import com.sabap.backend.repository.PostImageRepository;

/**
 * 学生の投稿を、作る（B-3）・直す（G-3）・消す（G-4・定時バッチ）係。写真ファイルの保存と削除もここで行う。
 * 12/17 作成。
 */
@Service
public class StudentPostService {

    /** B-3・G-3 で送ってもらう内容（写真以外）。項目名はフロントの api/items.js・api/myPosts.js と同じ */
    public record PostForm(String itemName, String itemCategory, String foundAt, String building, String floor,
            String locationDetail, String itemStatus, String itemDescription) {
    }

    private final LostItemPostRepository lostItemPostRepository;
    private final PostImageRepository postImageRepository;
    private final ApplicationRepository applicationRepository;
    private final ApplicationImageRepository applicationImageRepository;
    private final ImageStorageService imageStorageService;
    private final NotificationService notificationService;

    public StudentPostService(LostItemPostRepository lostItemPostRepository, PostImageRepository postImageRepository,
            ApplicationRepository applicationRepository, ApplicationImageRepository applicationImageRepository,
            ImageStorageService imageStorageService, NotificationService notificationService) {
        this.lostItemPostRepository = lostItemPostRepository;
        this.postImageRepository = postImageRepository;
        this.applicationRepository = applicationRepository;
        this.applicationImageRepository = applicationImageRepository;
        this.imageStorageService = imageStorageService;
        this.notificationService = notificationService;
    }

    /**
     * B-3 落とし物の投稿。写真は1〜4枚（必須）。戻り値: 作った投稿の ID
     * 入力がおかしい 400 INVALID_INPUT ／ 写真でないファイル 400 INVALID_IMAGE
     */
    @Transactional
    public Integer create(Integer userId, PostForm form, List<MultipartFile> images) {
        List<MultipartFile> files = nonEmpty(images);
        requireImageCount(files.size());
        LostItemPost post = new LostItemPost();
        post.setUserId(userId);
        apply(post, form);
        lostItemPostRepository.save(post);

        saveImages(post.getPostId(), List.of(), imageStorageService.saveAll(files, ImageStorageService.POSTS));
        return post.getPostId();
    }

    /**
     * G-3 自分の投稿の編集。写真は「そのまま残す写真」（今の写真の URL）＋「新しい写真」で、合わせて1〜4枚。
     * 並び順は、残す写真 → 新しい写真（【仮】フロントの並びと少し違うことがある）。
     * 無い・自分の投稿ではない 404 NOT_FOUND ／ 学生厚生未到着でない 409 NOT_EDITABLE（フロントの仮データと同じ）
     * 保管場所が変わったら、申請した学生全員に STATUS_UPDATED を1人1件通知する（要件定義書 通知機能）。
     */
    @Transactional
    public void update(Integer userId, Integer postId, PostForm form, List<String> keepImageUrls,
            List<MultipartFile> images) {
        // 12/17: 投稿に鍵をかけて読む（申請・管理者の操作と同時でも壊れないように）
        LostItemPost post = lostItemPostRepository.findByIdForUpdate(postId)
                .filter(p -> userId.equals(p.getUserId()))
                .orElseThrow(() -> ApiException.notFound("投稿"));
        if (!"NOT_ARRIVED".equals(post.getItemStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_EDITABLE",
                    "学生厚生に到着済みなどのため、編集できません。");
        }

        // 残す写真: URL から写真の番号を取り出す。この投稿の写真でなければ、入力がおかしい
        List<PostImage> current = postImageRepository.findByPostIdOrderByImageNumberAsc(postId);
        Map<Integer, PostImage> currentById = new LinkedHashMap<>();
        current.forEach(image -> currentById.put(image.getPostImageId(), image));
        List<String> keptPaths = new ArrayList<>();
        for (String url : keepImageUrls == null ? List.<String>of() : keepImageUrls) {
            PostImage image = ImageUrls.parsePostImageId(url).map(currentById::get)
                    .orElseThrow(() -> invalid("残す写真の指定が正しくありません。"));
            if (!keptPaths.contains(image.getImagePath())) {
                keptPaths.add(image.getImagePath());
            }
        }
        List<MultipartFile> files = nonEmpty(images);
        requireImageCount(keptPaths.size() + files.size());

        String oldStatus = post.getItemStatus();
        apply(post, form);
        lostItemPostRepository.save(post);

        // 写真の行は、いったん全部消してから並べ直す（image_number を 1 から振り直すため）
        List<String> removedPaths = current.stream().map(PostImage::getImagePath)
                .filter(path -> !keptPaths.contains(path)).toList();
        postImageRepository.deleteAll(current);
        postImageRepository.flush(); // 先に消しておかないと、同じ番号の行がぶつかる（post_id と image_number の組は1つだけ）
        saveImages(postId, keptPaths, imageStorageService.saveAll(files, ImageStorageService.POSTS));
        imageStorageService.deleteAfterCommit(removedPaths);

        if (!Objects.equals(oldStatus, post.getItemStatus())) {
            notifyAllApplicants(post, NotificationService.STATUS_UPDATED);
        }
    }

    /**
     * G-4 自分の投稿を消す（12/17: コントローラーから移した。鍵をかけて、確かめてから消すまでを1つの @Transactional にするため）。
     * 無い・自分の投稿ではない 404 NOT_FOUND ／ 学生厚生未到着でない・受け取り申請がある 409 NOT_DELETABLE
     * 投稿に鍵をかけるので、同じときに申請が来ても「申請があるのに消える」ことはない
     */
    @Transactional
    public void deleteMine(Integer userId, Integer postId) {
        LostItemPost post = lostItemPostRepository.findByIdForUpdate(postId)
                .filter(p -> userId.equals(p.getUserId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "投稿が見つかりません。"));
        if (!"NOT_ARRIVED".equals(post.getItemStatus()) || applicationRepository.existsByPostId(postId)) {
            throw new ApiException(HttpStatus.CONFLICT, "NOT_DELETABLE",
                    "学生厚生に到着済みか、受け取り申請があるため削除できません。");
        }
        deletePosts(List.of(post));
    }

    /**
     * 投稿を消す（G-4・定時バッチ）。申請・受け渡し・メッセージ・通知・写真の行は、DB の ON DELETE CASCADE で一緒に消える。
     * 写真ファイル（投稿の写真と、その投稿への申請の写真）は、DB の削除が確定してから消す。
     */
    @Transactional
    public void deletePosts(Collection<LostItemPost> posts) {
        if (posts.isEmpty()) {
            return;
        }
        List<Integer> postIds = posts.stream().map(LostItemPost::getPostId).toList();
        List<Integer> applicationIds = applicationRepository.findByPostIdIn(postIds).stream()
                .map(Application::getApplicationId).toList();
        List<String> paths = Stream.concat(
                postImageRepository.findByPostIdInOrderByImageNumberAsc(postIds).stream().map(PostImage::getImagePath),
                applicationIds.isEmpty() ? Stream.<String>empty()
                        : applicationImageRepository.findByApplicationIdIn(applicationIds).stream()
                                .map(ApplicationImage::getImagePath))
                .toList();
        lostItemPostRepository.deleteAll(posts);
        imageStorageService.deleteAfterCommit(paths);
    }

    /** その落とし物に申請した学生全員に、1人1件通知する（新しい申請に付ける） */
    private void notifyAllApplicants(LostItemPost post, String type) {
        Map<Integer, Application> latestByUser = new LinkedHashMap<>();
        for (Application a : applicationRepository.findByPostIdOrderByCreatedAtDesc(post.getPostId())) {
            latestByUser.putIfAbsent(a.getUserId(), a);
        }
        latestByUser.values().forEach(a -> notificationService.notifyApplicant(a, post, type));
    }

    private void saveImages(Integer postId, List<String> keptPaths, List<String> newPaths) {
        int number = 1;
        for (String path : Stream.concat(keptPaths.stream(), newPaths.stream()).toList()) {
            PostImage image = new PostImage();
            image.setPostId(postId);
            image.setImagePath(path);
            image.setImageNumber(number++);
            postImageRepository.save(image);
        }
    }

    /**
     * 入力を確かめて、投稿に入れる（入力チェックの決まりは、フロントの G021・G029 と同じ）。
     * 落とし物名 1〜50字（必須）／ カテゴリー・号館・階数は一覧の中から（必須）／ 発見場所の詳細 200字以内 ／
     * 発見日時 必須・未来は不可 ／ 保管場所 学生厚生未到着か到着済み ／ 特徴 200字以内
     */
    private void apply(LostItemPost post, PostForm form) {
        String itemName = trim(form.itemName());
        if (itemName.isEmpty() || itemName.length() > 50) {
            throw invalid("落とし物名は1〜50文字で入力してください。");
        }
        String category = trim(form.itemCategory());
        if (!PostOptions.CATEGORIES.contains(category)) {
            throw invalid("カテゴリーを選んでください。");
        }
        String building = trim(form.building());
        String floor = trim(form.floor());
        if (!PostOptions.isValidLocation(building, floor)) {
            throw invalid("発見場所（号館・階数）を選んでください。");
        }
        String locationDetail = trim(form.locationDetail());
        if (locationDetail.length() > 200) {
            throw invalid("発見場所の詳細は200文字以内で入力してください。");
        }
        LocalDateTime foundAt = parseFoundAt(form.foundAt());
        String status = trim(form.itemStatus());
        status = PostOptions.ITEM_STATUS_LABELS.getOrDefault(status, status);
        if (!PostOptions.STUDENT_ITEM_STATUSES.contains(status)) {
            throw invalid("現在の保管場所を選んでください。");
        }
        String description = trim(form.itemDescription());
        if (description.length() > 200) {
            throw invalid("特徴は200文字以内で入力してください。");
        }

        post.setItemName(itemName);
        post.setCategory(category);
        post.setBuilding(building);
        post.setFloor(floor);
        post.setLocationDetail(locationDetail);
        post.setFoundAt(foundAt);
        post.setItemStatus(status);
        post.setDescription(description);
    }

    /** 発見日時（'2026-12-17T10:30' の形）。未来は不可（【仮】時計のずれを考えて、5分先までは許す） */
    private static LocalDateTime parseFoundAt(String value) {
        LocalDateTime foundAt;
        try {
            foundAt = LocalDateTime.parse(trim(value));
        } catch (DateTimeParseException e) {
            throw invalid("発見日時を入力してください。");
        }
        if (foundAt.isAfter(LocalDateTime.now().plusMinutes(5))) {
            throw invalid("未来の日時は指定できません。");
        }
        return foundAt;
    }

    static void requireImageCount(int count) {
        if (count < 1 || count > ImageStorageService.MAX_IMAGES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IMAGE", "写真は1〜4枚にしてください。");
        }
    }

    /** 空のファイル（何も選ばれていない欄）を除く */
    static List<MultipartFile> nonEmpty(List<MultipartFile> files) {
        return files == null ? List.of() : files.stream().filter(f -> f != null && !f.isEmpty()).toList();
    }

    static String trim(String value) {
        return Optional.ofNullable(value).map(String::strip).orElse("");
    }

    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_INPUT", message);
    }
}
