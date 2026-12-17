package com.sabap.backend.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 投稿（B-3）・編集（G-3）で選べる値の一覧。フロントの frontend-student/src/utils/postOptions.js と同じ中身にしている。
 * 【仮】カテゴリー・号館の選択肢は、設計書に一覧が無い（内部設計書 第12章）。片方を変えたら、もう片方も変える。
 *
 * 12/17 作成。
 */
public final class PostOptions {

    /** カテゴリー（lost_item_posts.category に入れる値） */
    public static final Set<String> CATEGORIES = Set.of(
            "かばん・小物入れ", "衣類", "装飾品", "文具・書籍", "電子機器", "生活用品", "貴重品", "その他");

    /** 号館 → その号館の階数（lost_item_posts.building・floor に入れる値。12/14 実際の建物に合わせた） */
    public static final Map<String, List<String>> BUILDING_FLOORS = buildingFloors();

    /** 学生が選べる保管場所（受け渡し済み・処分済みは、管理者の操作やバッチだけが入れる） */
    public static final Set<String> STUDENT_ITEM_STATUSES = Set.of("NOT_ARRIVED", "ARRIVED");

    /** 画面の表示名で送られてきたときのための対応表（フロントは基本コードで送るが、念のため） */
    public static final Map<String, String> ITEM_STATUS_LABELS = Map.of(
            "学生厚生未到着", "NOT_ARRIVED",
            "学生厚生到着済み", "ARRIVED");

    private PostOptions() {
    }

    private static Map<String, List<String>> buildingFloors() {
        Map<String, List<String>> map = new LinkedHashMap<>();
        map.put("1号館", withBasement(14));
        map.put("2号館", withBasement(10));
        map.put("3号館", List.of("1階", "1.5階", "2階", "3階", "4階"));
        map.put("4号館", floorsUpTo(10));
        map.put("5号館", withBasement(12));
        map.put("その他", List.of("屋外", "その他"));
        return Map.copyOf(map);
    }

    private static List<String> floorsUpTo(int n) {
        List<String> floors = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            floors.add(i + "階");
        }
        return List.copyOf(floors);
    }

    private static List<String> withBasement(int n) {
        List<String> floors = new ArrayList<>();
        floors.add("地下1階");
        floors.addAll(floorsUpTo(n));
        return List.copyOf(floors);
    }

    /** 号館と階数の組み合わせが、一覧にあるか */
    public static boolean isValidLocation(String building, String floor) {
        List<String> floors = BUILDING_FLOORS.get(building);
        return floors != null && floors.contains(floor);
    }
}
