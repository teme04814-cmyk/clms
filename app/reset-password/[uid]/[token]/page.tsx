import ResetPasswordForm from '@/components/auth/reset-password-form'

export default function ResetPasswordPage({ params }: { params: { uid: string; token: string } }) {
  const { uid, token } = params
  return <ResetPasswordForm uid={uid} token={token} />
}
