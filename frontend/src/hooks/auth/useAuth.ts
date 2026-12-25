// src/hooks/auth/useAuth.ts

import { useState } from "react";
import api, { getCsrfCookie } from "../../api/axios";
import { useAuthStore } from "../../store/auth/useAuthStore.ts";
import { announceAchievements } from "../../store/ui/useAchievementNotificationStore.ts";
import { t } from "../../i18n/index.ts";

type RegisterInput = {
	username: string;
	email: string;
	password: string;
	confirmPassword: string;
};

type LoginInput = {
	email: string;
	password: string;
	remember?: boolean;
};

type UpdateProfileInput = {
	username?: string;
	email?: string;
	password?: string;
};

export function useAuth() {
	const { id, user, look, isGuest, role, setAuth, logout } = useAuthStore();
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	/** Errores de validación, por campo */
	const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

	const clearError = () => {
		setError("");
		setFieldErrors({});
	};

	const register = async (input: RegisterInput) => {
		clearError();

		if (input.password !== input.confirmPassword) {
			setFieldErrors({ confirmPassword: [t("common:useAuth.lasContrasenasNoCoinciden")] });
			return false;
		}

		setIsLoading(true);
		try {
			await getCsrfCookie();

			await api.post("/register", {
				username: input.username,
				email: input.email,
				password: input.password,
				password_confirmation: input.confirmPassword,
			});

			return true;
		} catch (err: any) {
			const errors = err.response?.data?.errors;
			if (errors) setFieldErrors(errors);
			else setError(err.response?.data?.message || err.response?.data?.error || t("common:useAuth.noHemosPodidoCrearLaCuenta"));
			return false;
		} finally {
			setIsLoading(false);
		}
	};

	const login = async (input: LoginInput) => {
		clearError();
		setIsLoading(true);

		try {
			await getCsrfCookie();

			const res = await api.post("/login", input);

			setAuth(
				res.data.user.id,
				res.data.user.username,
				res.data.user.look,
				false,
				res.data.user.role,
				res.data.user.socialAccounts,
				res.data.user.joinedAt,
				res.data.user.achievements,
			);
			announceAchievements(res.data.newAchievements);
			return true;
		} catch (err: any) {
			setError(err.response?.data?.message || err.response?.data?.error || t("common:useAuth.credencialesIncorrectas"));
			return false;
		} finally {
			setIsLoading(false);
		}
	};

	const updateProfile = async (data: UpdateProfileInput) => {
		if (!id) return false;

		clearError();
		setIsLoading(true);

		try {
			await getCsrfCookie();
			const res = await api.put(`/users/${id}`, data);

			if (res.data.user && res.data.user.username !== user) {
				useAuthStore.setState({ user: res.data.user.username });
				if (typeof window !== "undefined") {
					localStorage.setItem("user", res.data.user.username);
				}
			}

			return true;
		} catch (err: any) {
			setError(err.response?.data?.message || err.response?.data?.error || t("common:useAuth.errorAlActualizarElPerfil"));
			throw err;
		} finally {
			setIsLoading(false);
		}
	};

	return {
		id,
		user,
		look,
		isGuest,
		role,
		isLoading,
		error,
		fieldErrors,
		clearError,
		login,
		register,
		logout,
		updateProfile,
	};
}
