<?php
// app/Services/Auth/SocialAuthService.php

namespace App\Services\Auth;

use App\Models\User;
use App\Models\SocialAccount;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Contracts\User as SocialUser;

class SocialAuthService
{
    public function findOrCreateUser(SocialUser $socialUser, string $provider, ?User $currentUser = null): User
    {
        // CASO A: EL USUARIO YA ESTÁ LOGUEADO
        if ($currentUser) {
            // Verificar si esta cuenta social ya está vinculada a otro usuario distinto
            $socialAccount = SocialAccount::where('provider_name', $provider)
                ->where('provider_id', $socialUser->getId())
                ->first();

            if ($socialAccount && $socialAccount->user_id !== $currentUser->id) {
                // Evita que vinculen una cuenta de Google que ya le pertenece a otra persona
                throw new \Exception("VND_ALREADY_LINKED_TO_OTHER");
            }

            if (!$socialAccount) {
                // Vincular la cuenta de Google/Discord al usuario admin actual
                $this->linkSocialAccount($currentUser, $socialUser, $provider);
            }

            return $currentUser;
        }

        // CASO B: EL USUARIO NO ESTÁ LOGUEADO
        // Buscar si esta cuenta social específica ya está registrada
        $socialAccount = SocialAccount::where('provider_name', $provider)
            ->where('provider_id', $socialUser->getId())
            ->first();

        if ($socialAccount) {
            return $socialAccount->user;
        }

        // Cuenta social nueva sin sesión iniciada: solo se puede crear un usuario nuevo.
        // Nunca se vincula a una cuenta existente por coincidir el correo (evita el robo de cuentas);
        // la vinculación se hace desde el perfil, con la sesión ya iniciada.
        $email = $socialUser->getEmail();

        if ($email) {
            if (!$this->hasVerifiedEmail($socialUser, $provider)) {
                throw new \Exception("VND_EMAIL_NOT_VERIFIED");
            }

            if (User::where('email', $email)->exists()) {
                throw new \Exception("VND_ACCOUNT_EXISTS");
            }
        }

        // No existe ni la cuenta social ni el email. Crear un usuario nuevo.
        return $this->createOAuthUser($socialUser, $provider);
    }

    /**
     * Indica si el proveedor confirma que el correo pertenece a quien inicia sesión.
     */
    private function hasVerifiedEmail(SocialUser $socialUser, string $provider): bool
    {
        $raw = $socialUser->getRaw();
        $flag = $provider === 'discord' ? 'verified' : 'email_verified';

        return filter_var($raw[$flag] ?? false, FILTER_VALIDATE_BOOLEAN);
    }

    private function createOAuthUser(SocialUser $socialUser, string $provider): User
    {
        // Usar una transacción para que, si falla la creación de la cuenta social, 
        // no se quede un usuario "huérfano" en la base de datos.
        return DB::transaction(function () use ($socialUser, $provider) {

            $username = $this->generateUsername();

            $email = $socialUser->getEmail() ?? "{$provider}_{$socialUser->getId()}@oauth.noemail";

            // Creamos la Identidad Central
            $user = User::create([
                'username' => $username,
                'email'    => $email,
                'password' => null,
                'role'     => 'user',
                'is_guest' => false,
            ]);

            // Vincular su primer método de acceso
            $this->linkSocialAccount($user, $socialUser, $provider);

            return $user;
        });
    }

    private function linkSocialAccount(User $user, SocialUser $socialUser, string $provider): void
    {
        $user->socialAccounts()->create([
            'provider_name'   => $provider,
            'provider_id'     => $socialUser->getId(),
        ]);
    }

    /**
     * Desvincula un proveedor social, requiriendo contraseña si es la última forma de acceso.
     */
    public function unlinkSocialAccount(User $user, string $provider, ?string $password): User
    {
        return DB::transaction(function () use ($user, $provider, $password) {
            $hasPassword = !is_null($user->password);
            $socialAccountsCount = $user->socialAccounts()->count();

            // Si no tiene contraseña y solo le queda esta cuenta social, debe crear una
            if (!$hasPassword && $socialAccountsCount === 1) {
                if (!$password) {
                    throw new \Exception("PASSWORD_REQUIRED");
                }

                $user->update([
                    'password' => Hash::make($password)
                ]);
            }

            // Eliminar la cuenta social específica
            $user->socialAccounts()->where('provider_name', $provider)->delete();

            return $user;
        });
    }

    /**
     * Alias neutro: el nombre de Google o Discord puede ser el real, y aquí es público.
     * Se puede cambiar desde el perfil.
     */
    private function generateUsername(): string
    {
        do {
            $username = 'Empleado_' . random_int(100000, 999999);
        } while (User::withTrashed()->where('username', $username)->exists());

        return $username;
    }
}
