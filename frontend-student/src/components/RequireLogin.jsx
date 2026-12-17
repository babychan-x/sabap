// ログインが必要な画面を囲む部品（12/17 作成）。App.jsx で、ログインが必要な画面の Route をこの中に入れる。
// 画面を開くたびに、サーバーに「ログイン中か」を聞く（api/me.js の getMe → GET /api/student/me）。
//   ログインしていない（401）: ログイン画面へ移る（URL を打って開いても、画面を見せない）
//   ログイン中               : 中の画面（Outlet）を出す
//   通信の失敗など           : 中の画面を出す（データはサーバーが断るので、画面がそれぞれのエラーを出す。仮）
// 確かめている間は、何も出さない（一瞬だけ白い画面になる）。
// ※ データを守っているのはサーバー（API がログインを確かめている）。この部品は「画面の枠やフォームも見せない」ためのもの。
import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getMe } from '../api/me'

export default function RequireLogin() {
  const location = useLocation()
  // 'checking' = 確かめ中 / 'ok' = 画面を出す / 'login' = ログイン画面へ
  const [status, setStatus] = useState('checking')

  // 画面（URL）が変わるたびに確かめる（ログインが切れたときにも、ログイン画面へ戻すため）
  useEffect(() => {
    let ignore = false // 画面を離れたあとに届いた結果は使わない
    getMe()
      .then(() => {
        if (!ignore) setStatus('ok')
      })
      .catch((err) => {
        if (!ignore) setStatus(err?.status === 401 ? 'login' : 'ok')
      })
    return () => {
      ignore = true
    }
  }, [location.pathname])

  if (status === 'login') return <Navigate to="/login" replace />
  if (status === 'checking') return null
  return <Outlet />
}
