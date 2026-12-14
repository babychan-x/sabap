package com.sabap.backend.config;

/**
 * セッション（ログイン状態をサーバーが覚えておく場所）に入れるものの名前。
 * 12/14 チームで決定: ログイン方式はセッション（cookie）。
 *
 * しくみ:
 *   ログインに成功すると、サーバーはセッションに「誰がログインしたか」を入れ、ブラウザに JSESSIONID という cookie（合言葉）を渡す。
 *   ブラウザは次から自動でその cookie を付けて来るので、サーバーはセッションを見て「誰か」が分かる。
 *
 * 名前をここにまとめて、ログイン（A-1）・自分の情報（F-1）・パスワード変更（A-8）などで同じ名前を使う。
 */
public final class SessionKeys {

    /** ログイン中の学生の users.user_id（Integer）。無ければログインしていない */
    public static final String STUDENT_USER_ID = "STUDENT_USER_ID";

    /** ログイン中の管理者の admins.admin_id（Integer）。無ければログインしていない */
    public static final String ADMIN_ID = "ADMIN_ID";

    // ※ 学生用と管理者用で名前を分けている。開発中は localhost:5173（学生用）と 5174（管理者用）が
    //   同じ cookie（同じセッション）を使うので、同じ名前だと、片方のログインがもう片方を上書きしてしまうため。

    private SessionKeys() {
    }
}
