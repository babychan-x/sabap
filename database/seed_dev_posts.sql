-- ============================================================
-- お試しデータ（開発用）: 学生2人と、落とし物の投稿 22 件
-- 12/14 作成（仮）。写真・申請・受け渡し・メッセージ・通知は、まだ入れていない（あとで別のファイルで足す）
--
-- ■ 中身
--   ・学生2人（どちらも架空の人。メールアドレスは seed- で始まる。example.ac.jp は実在しない例示用のドメイン）
--       seed-ringo@example.ac.jp  … りんご（ログイン中の学生の役。「自分の投稿」の投稿者）
--       seed-poster@example.ac.jp … テスト投稿者（「みんなの投稿」の投稿者）
--   ・落とし物の投稿: フロントの仮データと同じ中身
--       みんなの投稿 13 件 = frontend-student/src/mock/items.js（1件は管理者に非表示にされた投稿 is_public = false）
--       自分の投稿   9 件 = frontend-student/src/mock/myPosts.js
--     ※ post_id は DB が自動で付けるので、仮データの postId とは番号が違う
--     ※ 保管場所が「受け渡し済み」（RETURNED）の投稿もあるが、申請・受け渡しのデータはまだ無い（あとで足す）
--
-- ■ 注意
--   ・password_hash は本物のハッシュではない（ログインの方式が決まっていないため）。このままではログインできない（仮）
--   ・2回流すと止まる（学生がもう入っていたら、何も入れずにエラーで終わる）
--   ・消すときは database/seed_dev_posts_delete.sql を流す（seed- の学生と、その投稿だけを消す）
--   ・このファイルはスクリプトで作った（フロントの仮データから）。手で直しても大丈夫
-- ============================================================

SET client_encoding = 'UTF8';

BEGIN;

-- もう入っていたら止める（2回入らないように）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.users WHERE email LIKE 'seed-%@example.ac.jp') THEN
        RAISE EXCEPTION 'お試しデータは、もう入っています（消すときは seed_dev_posts_delete.sql）';
    END IF;
END $$;

-- 学生2人（アイコンの番号は、フロントの仮データと同じ）
INSERT INTO public.users (nickname, icon_number, email, password_hash, email_verified)
VALUES
  ('りんご', 14, 'seed-ringo@example.ac.jp', 'SEED-NOT-A-REAL-HASH', true),
  ('テスト投稿者', 3, 'seed-poster@example.ac.jp', 'SEED-NOT-A-REAL-HASH', true);

-- みんなの投稿（mock/items.js）
INSERT INTO public.lost_item_posts
  (user_id, item_name, category, description, building, floor, location_detail, found_at, item_status, is_public, created_at)
VALUES
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '黒い折り畳み財布', '貴重品', NULL, '1号館', '1階', NULL, '2026-10-13 16:00:00', 'NOT_ARRIVED', true, '2026-10-13 16:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '二つ折り財布（こげ茶）', '貴重品', 'カードが数枚入っている', '2号館', '1階', NULL, '2026-10-13 15:00:00', 'ARRIVED', true, '2026-10-13 15:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'ピンクの財布', '貴重品', '小さいキーホルダー付き', 'その他', 'その他', '体育館', '2025-12-11 14:00:00', 'ARRIVED', true, '2025-12-11 14:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '茶色の財布', '貴重品', NULL, 'その他', 'その他', '食堂', '2026-10-09 13:00:00', 'RETURNED', true, '2026-10-09 13:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'iPhone（白）', '電子機器', '透明のケース', '2号館', '3階', NULL, '2026-10-12 15:00:00', 'ARRIVED', true, '2026-10-12 15:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '青の水筒', '生活用品', NULL, 'その他', 'その他', '体育館', '2026-06-11 14:00:00', 'RETURNED', true, '2026-06-11 14:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'グレーのマフラー', '衣類', NULL, 'その他', 'その他', '学生食堂', '2025-10-05 18:00:00', 'DISPOSED', true, '2025-10-05 18:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '腕時計（シルバー）', '装飾品', '文字盤が白い、金属ベルトの腕時計', '4号館', '3階', NULL, '2026-11-30 10:20:00', 'NOT_ARRIVED', true, '2026-11-30 10:20:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'USBメモリ（青）', '電子機器', NULL, '5号館', '2階', NULL, '2026-11-29 17:40:00', 'NOT_ARRIVED', true, '2026-11-29 17:40:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'ペンケース（花柄）', '文具・書籍', '中にペンとはさみが入っている', '2号館', '1階', NULL, '2026-11-27 12:10:00', 'ARRIVED', true, '2026-11-27 12:10:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'ニット帽（からし色）', '衣類', '中庭のベンチに置いてあった', 'その他', '屋外', NULL, '2026-11-25 08:50:00', 'ARRIVED', true, '2026-11-25 08:50:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), 'キャップ（ベージュ）', '衣類', '前に白い文字の刺しゅうがある', 'その他', '屋外', NULL, '2026-11-22 19:00:00', 'ARRIVED', true, '2026-11-22 19:00:00'::timestamp + interval '30 minutes'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-poster@example.ac.jp'), '黒いジャケット', '衣類', NULL, 'その他', '屋外', NULL, '2026-11-19 18:30:00', 'ARRIVED', false, '2026-11-19 18:30:00'::timestamp + interval '30 minutes');

-- 自分の投稿（mock/myPosts.js。りんごの投稿）
INSERT INTO public.lost_item_posts
  (user_id, item_name, category, description, building, floor, location_detail, found_at, item_status, is_public, created_at)
VALUES
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), '眼鏡', '生活用品', NULL, '4号館', '3階', NULL, '2026-10-12 18:00:00', 'NOT_ARRIVED', true, '2026-10-12 18:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), 'ボールペン三本', 'その他', 'ピンク・水色・緑のペンが1本ずつ', '2号館', '1階', NULL, '2026-10-12 15:00:00', 'NOT_ARRIVED', true, '2026-10-12 15:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), '折りたたみ傘(黒)', '生活用品', NULL, 'その他', 'その他', '体育館', '2026-09-12 13:00:00', 'ARRIVED', true, '2026-09-12 13:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), '水筒ボトル(透明)', 'その他', '蓋にコルクが付いている', 'その他', 'その他', '体育館', '2026-06-12 13:00:00', 'RETURNED', true, '2026-06-12 13:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), 'キーホルダーと鍵', 'その他', 'クマのキーホルダーと鍵2本', '1号館', '2階', NULL, '2026-03-11 13:00:00', 'ARRIVED', true, '2026-03-11 13:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), '充電ケーブル', 'その他', 'ケーブルは白色', 'その他', 'その他', '食堂', '2026-06-12 13:00:00', 'NOT_ARRIVED', true, '2026-06-12 13:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), '英単語ターゲット1900', 'その他', '表紙に付箋がたくさん貼ってある', 'その他', 'その他', '図書館', '2026-10-10 16:30:00', 'RETURNED', true, '2026-10-10 16:30:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), 'ワイヤレスイヤホン（白）', 'その他', '充電ケースに入っている', '5号館', '1階', NULL, '2026-09-08 12:00:00', 'RETURNED', true, '2026-09-08 12:00:00'),
  ((SELECT user_id FROM public.users WHERE email = 'seed-ringo@example.ac.jp'), 'クマのぬいぐるみ', 'その他', '手のひらくらいの大きさ', 'その他', 'その他', '体育館', '2026-06-05 17:00:00', 'RETURNED', true, '2026-06-05 17:00:00');

COMMIT;
