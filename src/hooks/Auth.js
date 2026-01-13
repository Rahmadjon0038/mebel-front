import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
	token: '@mebel/token',
	user: '@mebel/user',
};

const AuthContext = createContext(null);

const safeParseJson = (value) => {
	if (typeof value !== 'string') {
		return null;
	}
	try {
		return JSON.parse(value);
	} catch (error) {
		console.warn('AUTH_JSON_PARSE_FAILED', error);
		return null;
	}
};

export const AuthProvider = ({ children }) => {
	const [user, setUser] = useState(null);
	const [token, setToken] = useState(null);
	const [isBootstrapping, setIsBootstrapping] = useState(true);

	useEffect(() => {
		const bootstrap = async () => {
			try {
				const entries = await AsyncStorage.multiGet([
					STORAGE_KEYS.token,
					STORAGE_KEYS.user,
				]);
				const storedToken = entries.find(([key]) => key === STORAGE_KEYS.token)?.[1];
				const storedUser = entries.find(([key]) => key === STORAGE_KEYS.user)?.[1];

				if (storedToken && storedUser) {
					setToken(storedToken);
					setUser(safeParseJson(storedUser));
				}
			} catch (error) {
				console.warn('AUTH_BOOTSTRAP_FAILED', error);
			} finally {
				setIsBootstrapping(false);
			}
		};

		bootstrap();
	}, []);

	const setAuthState = useCallback(async ({ token: nextToken, user: nextUser } = {}) => {
		setToken(nextToken ?? null);
		setUser(nextUser ?? null);

		try {
			if (nextToken && nextUser) {
				await AsyncStorage.multiSet([
					[STORAGE_KEYS.token, nextToken],
					[STORAGE_KEYS.user, JSON.stringify(nextUser)],
				]);
			} else {
				await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
			}
		} catch (error) {
			console.warn('AUTH_PERSIST_FAILED', error);
		}
	}, []);

	const logout = useCallback(async () => {
		await setAuthState({ token: null, user: null });
	}, [setAuthState]);

	const value = useMemo(
		() => ({
			user,
			token,
			isAuthenticated: Boolean(user && token),
			isBootstrapping,
			setAuthState,
			logout,
		}),
		[user, token, isBootstrapping, setAuthState, logout],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error('useAuth must be used inside AuthProvider');
	}

	return context;
};

export default useAuth;
