package com.sabap.backend.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

/**
 * 写真ファイルを、保存する・読む・消す係（12/14 チームで決定。12/17 作成）。
 *
 * 置き場所: 保存先のフォルダー（app.upload.root）の下の posts/（投稿の写真）と applications/（申請の写真）
 *   VPS      : /home/wsp/uploads（何も設定しないとき）
 *   各自のPC : 環境変数 UPLOAD_ROOT で、自分のパソコンのフォルダーに変える（例: C:/Users/○○/uploads）
 * DB の image_path には、保存先のフォルダーからの相対パス（例: posts/3f2a…b47.jpg）を入れる。
 * ファイル名は UUID（ランダムな名前）にする: 名前が重ならない・推測されない・元のファイル名（個人の情報）が残らない。
 *
 * ブラウザには、このファイルの場所を見せない。写真は ImageController（/api/images/...）を通して渡す。
 */
@Service
public class ImageStorageService {

    /** 投稿の写真のフォルダー名 */
    public static final String POSTS = "posts";
    /** 申請の写真のフォルダー名 */
    public static final String APPLICATIONS = "applications";
    /** 1回に付けられる写真の枚数（DB の image_number も 1〜4） */
    public static final int MAX_IMAGES = 4;

    /**
     * 友達が DB に入れたお試しデータは、image_path が VPS のフルパス（/home/wsp/uploads/posts/…）になっている。
     * その形でも読めるように、この先頭を取り除いてから相対パスとして扱う。
     */
    private static final String VPS_ROOT_PREFIX = "/home/wsp/uploads/";

    private static final Logger log = LoggerFactory.getLogger(ImageStorageService.class);

    private final Path root;

    public ImageStorageService(@Value("${app.upload.root}") String root) {
        this.root = Paths.get(root).toAbsolutePath().normalize();
    }

    /** 写真の種類（ファイルの中身の先頭で見分ける。拡張子や送られてきた種類の名前は信用しない） */
    private enum ImageType {
        JPEG("jpg", "image/jpeg"), PNG("png", "image/png"), GIF("gif", "image/gif"), WEBP("webp", "image/webp");

        final String extension;
        final String mediaType;

        ImageType(String extension, String mediaType) {
            this.extension = extension;
            this.mediaType = mediaType;
        }
    }

    /**
     * 写真を UUID の名前で保存して、DB に入れる相対パス（例: posts/3f2a…b47.jpg）を返す。
     * 写真でないファイル（JPEG・PNG・GIF・WebP 以外）は 400 INVALID_IMAGE。
     * DB への書き込みが失敗して取り消されたら（ロールバック）、保存したファイルも自動で消す。
     */
    public List<String> saveAll(Collection<MultipartFile> files, String folder) {
        List<String> saved = new ArrayList<>();
        try {
            for (MultipartFile file : files) {
                saved.add(save(file, folder));
            }
        } catch (RuntimeException e) {
            deleteNow(saved); // 途中で失敗したら、それまでに保存した分を消す
            throw e;
        }
        deleteOnRollback(saved);
        return saved;
    }

    private String save(MultipartFile file, String folder) {
        ImageType type = detect(file).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IMAGE",
                "写真は JPEG・PNG・GIF・WebP のファイルにしてください。"));
        String relative = folder + "/" + UUID.randomUUID() + "." + type.extension;
        Path target = resolve(relative).orElseThrow();
        try (InputStream in = file.getInputStream()) {
            Files.createDirectories(target.getParent());
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("写真を保存できませんでした: " + relative, e);
        }
        return relative;
    }

    /** ファイルの先頭の数バイト（写真の種類ごとに決まっている印）で、写真の種類を見分ける */
    private static Optional<ImageType> detect(MultipartFile file) {
        byte[] head = new byte[12];
        int n;
        try (InputStream in = file.getInputStream()) {
            n = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            return Optional.empty();
        }
        if (n >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return Optional.of(ImageType.JPEG);
        }
        if (n >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return Optional.of(ImageType.PNG);
        }
        if (n >= 4 && head[0] == 'G' && head[1] == 'I' && head[2] == 'F' && head[3] == '8') {
            return Optional.of(ImageType.GIF);
        }
        if (n >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return Optional.of(ImageType.WEBP);
        }
        return Optional.empty();
    }

    /**
     * DB の image_path から、本当のファイルの場所を出す。
     * 保存先のフォルダーの外を指している（"../" など）ときは空にする（ほかのファイルを読まれないように）。
     */
    public Optional<Path> resolve(String imagePath) {
        if (imagePath == null || imagePath.isBlank()) {
            return Optional.empty();
        }
        String relative = imagePath.replace('\\', '/');
        if (relative.startsWith(VPS_ROOT_PREFIX)) {
            relative = relative.substring(VPS_ROOT_PREFIX.length());
        }
        while (relative.startsWith("/")) {
            relative = relative.substring(1);
        }
        Path path = root.resolve(relative).normalize();
        return path.startsWith(root) ? Optional.of(path) : Optional.empty();
    }

    /** ファイルの拡張子から、ブラウザに伝える種類（Content-Type）を決める */
    public static String mediaTypeOf(Path path) {
        String name = path.getFileName().toString().toLowerCase();
        for (ImageType type : ImageType.values()) {
            if (name.endsWith("." + type.extension) || (type == ImageType.JPEG && name.endsWith(".jpeg"))) {
                return type.mediaType;
            }
        }
        return "application/octet-stream";
    }

    /**
     * 写真ファイルを消す。DB の処理の途中なら、DB への書き込みが確定してから（コミットのあと）消す。
     * （先に消すと、DB が取り消されたときに、行はあるのにファイルが無い、になってしまうため）
     */
    public void deleteAfterCommit(Collection<String> imagePaths) {
        List<String> paths = List.copyOf(imagePaths);
        if (paths.isEmpty()) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteNow(paths);
                }
            });
        } else {
            deleteNow(paths);
        }
    }

    /** DB の処理が取り消されたら（ロールバック）、新しく保存したファイルを消す */
    private void deleteOnRollback(List<String> saved) {
        if (saved.isEmpty() || !TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    deleteNow(saved);
                }
            }
        });
    }

    private void deleteNow(Collection<String> imagePaths) {
        for (String imagePath : imagePaths) {
            resolve(imagePath).ifPresent(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException e) {
                    log.warn("写真ファイルを消せませんでした: {}", imagePath, e); // 消せなくても、処理は続ける
                }
            });
        }
    }
}
