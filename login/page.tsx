import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { redirect } from 'next/navigation';
import { LoginForm } from './_components/login-form';

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect('/dashboard');

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.png" alt="Logo" className="h-12 w-12 object-contain" />
            <h1 className="font-display text-3xl font-bold tracking-tight">
              <span className="text-primary">Valo</span>Analytics Pro
            </h1>
          </div>
          <p className="text-muted-foreground">Análisis táctico profesional para Valorant</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
