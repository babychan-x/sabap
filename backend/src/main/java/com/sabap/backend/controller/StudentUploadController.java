package com.sabap.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.SessionAttribute;
import org.springframework.web.multipart.MultipartFile;

import com.sabap.backend.config.SessionKeys;
import com.sabap.backend.entity.Application;
import com.sabap.backend.service.ApiException;
import com.sabap.backend.service.StudentApplyService;
import com.sabap.backend.service.StudentPostService;
import com.sabap.backend.service.StudentPostService.PostForm;

/**
 * 学生が写真を送る API（窓口）を、ここに集めた（12/17 作成）。どれも multipart（写真つきのフォーム）で受け取る。
 *
 *   B-3 落とし物の投稿 POST /api/student/items                         → 201 { postId }
 *   E-3 受け取り申請   POST /api/student/items/{postId}/applications   → 201 { applicationId, applicationStatus }
 *   G-3 投稿の編集     PUT  /api/student/my-items/{postId}             → 200 { postId }
 *
 * 項目名は、フロントの api/items.js・api/applications.js・api/myPosts.js が送っている名前と同じ。
 * どれも、ログインしていないと 401 NOT_LOGGED_IN。写真の保存・入力チェックは service がする。
 */
@RestController
public class StudentUploadController {

    private final StudentPostService studentPostService;
    private final StudentApplyService studentApplyService;

    public StudentUploadController(StudentPostService studentPostService, StudentApplyService studentApplyService) {
        this.studentPostService = studentPostService;
        this.studentApplyService = studentApplyService;
    }

    private static Integer requireStudent(Integer userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "NOT_LOGGED_IN", "ログインしてください。");
        }
        return userId;
    }

    /** B-3 落とし物の投稿（G022 → G023）。写真（postImages）は1〜4枚 */
    @PostMapping("/api/student/items")
    public ResponseEntity<Map<String, Integer>> createPost(
            @RequestParam(required = false) String itemName,
            @RequestParam(required = false) String itemCategory,
            @RequestParam(required = false) String foundAt,
            @RequestParam(required = false) String building,
            @RequestParam(required = false) String floor,
            @RequestParam(required = false) String locationDetail,
            @RequestParam(required = false) String itemStatus,
            @RequestParam(required = false) String itemDescription,
            @RequestParam(name = "postImages", required = false) List<MultipartFile> postImages,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        Integer postId = studentPostService.create(requireStudent(userId),
                new PostForm(itemName, itemCategory, foundAt, building, floor, locationDetail, itemStatus,
                        itemDescription),
                postImages);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("postId", postId));
    }

    /** E-3 受け取り申請（G019 → G020）。写真（applicationImages）は0〜4枚 */
    @PostMapping("/api/student/items/{postId}/applications")
    public ResponseEntity<Map<String, Object>> apply(@PathVariable Integer postId,
            @RequestParam(required = false) String lostDetail,
            @RequestParam(required = false) String itemFeatures,
            @RequestParam(name = "applicationImages", required = false) List<MultipartFile> applicationImages,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        Application application = studentApplyService.apply(requireStudent(userId), postId, lostDetail,
                itemFeatures, applicationImages);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "applicationId", application.getApplicationId(),
                "applicationStatus", application.getApplicationStatus()));
    }

    /**
     * G-3 自分の投稿の編集（G030 → G031）。
     * 写真: keepPostImageUrls（そのまま残す写真の URL）＋ postImages（新しく追加した写真）で、合わせて1〜4枚
     */
    @PutMapping("/api/student/my-items/{postId}")
    public Map<String, Integer> updatePost(@PathVariable Integer postId,
            @RequestParam(required = false) String itemName,
            @RequestParam(required = false) String itemCategory,
            @RequestParam(required = false) String foundAt,
            @RequestParam(required = false) String building,
            @RequestParam(required = false) String floor,
            @RequestParam(required = false) String locationDetail,
            @RequestParam(required = false) String itemStatus,
            @RequestParam(required = false) String itemDescription,
            @RequestParam(name = "keepPostImageUrls", required = false) List<String> keepPostImageUrls,
            @RequestParam(name = "postImages", required = false) List<MultipartFile> postImages,
            @SessionAttribute(name = SessionKeys.STUDENT_USER_ID, required = false) Integer userId) {
        studentPostService.update(requireStudent(userId), postId,
                new PostForm(itemName, itemCategory, foundAt, building, floor, locationDetail, itemStatus,
                        itemDescription),
                keepPostImageUrls, postImages);
        return Map.of("postId", postId);
    }
}
