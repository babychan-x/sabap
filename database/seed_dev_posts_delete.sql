-- ============================================================
-- お試しデータ（seed_dev_posts.sql で入れたもの）を消す
-- 12/14 作成（仮）。メールアドレスが seed- で始まる学生と、その学生の投稿・申請・通知だけを消す（ほかの人のデータは消さない）
-- ============================================================

SET client_encoding = 'UTF8';

BEGIN;

-- 投稿を消すと、その投稿の写真・申請・受け渡し・メッセージ・通知も一緒に消える（外部キーの ON DELETE CASCADE）
DELETE FROM public.lost_item_posts
WHERE user_id IN (SELECT user_id FROM public.users WHERE email LIKE 'seed-%@example.ac.jp');

-- お試しの学生が、ほかの投稿に出した申請と、受け取った通知（あとで申請のお試しデータを足したとき用）
DELETE FROM public.applications
WHERE user_id IN (SELECT user_id FROM public.users WHERE email LIKE 'seed-%@example.ac.jp');
DELETE FROM public.notifications
WHERE user_id IN (SELECT user_id FROM public.users WHERE email LIKE 'seed-%@example.ac.jp');

-- 最後に、お試しの学生
DELETE FROM public.users WHERE email LIKE 'seed-%@example.ac.jp';

COMMIT;
