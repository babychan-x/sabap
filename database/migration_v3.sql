BEGIN;

-- 管理者の有効・無効状態を追加
ALTER TABLE public.admins
ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true;

-- 申請結果の既読・未読状態を追加
ALTER TABLE public.applications
ADD COLUMN is_result_read BOOLEAN NOT NULL DEFAULT false;

COMMIT;