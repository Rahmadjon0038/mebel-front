import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import AsyncStorage from '@react-native-async-storage/async-storage';

const register = async (registerData) => {
    const response = await axios.post('http://192.168.0.64:4000/api/auth/register', registerData);
    return response.data
}

const login = async (loginData) => {
    const response = await axios.post('http://192.168.0.64:4000/api/auth/login', loginData);
    return response.data
}

const getProfile = async () => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.get('http://192.168.0.64:4000/api/auth/profile', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    return response.data;
}

const getChats = async () => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.get('http://192.168.0.64:4000/api/chats', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    return response.data;
}

const createChat = async (targetUsername) => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.post('http://192.168.0.64:4000/api/chats/create', 
        { targetUsername },
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );
    return response.data;
}

const getChatDetails = async (chatId) => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.get(`http://192.168.0.64:4000/api/chats/${chatId}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    return response.data;
}

const getChatMessages = async ({ chatId, limit = 50, offset = 0 }) => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.get(`http://192.168.0.64:4000/api/chats/${chatId}/messages`, {
        params: { limit, offset },
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    return response.data;
}

const sendMessage = async ({ chatId, content }) => {
    const token = await AsyncStorage.getItem('token');
    const response = await axios.post(`http://192.168.0.64:4000/api/chats/${chatId}/messages`,
        { content },
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );
    return response.data;
}


export const useRegister = () => {
    const registerMutation = useMutation({
        mutationFn: register,
        onSuccess: (data, vars) => {
            if (vars.onSuccess) {
                vars.onSuccess(data)
            }
        },
        onError: (err, vars) => {
            if (vars.onError) {
                vars.onError(err)
            }
        }
    })

    return registerMutation
}

export const useLogin = () => {
    const loginMutation = useMutation({
        mutationFn: login,
        onSuccess: (data, vars) => {
            if (vars.onSuccess) {
                vars.onSuccess(data)
            }
        },
        onError: (err, vars) => {
            if (vars.onError) {
                vars.onError(err)
            }
        }
    })

    return loginMutation
}

export const useProfile = () => {
    return useQuery({
        queryKey: ['profile'],
        queryFn: getProfile
    });
}

export const useChats = () => {
    return useQuery({
        queryKey: ['chats'],
        queryFn: getChats
    });
}

export const useCreateChat = () => {
    return useMutation({
        mutationFn: createChat
    });
}

export const useChatDetails = (chatId) => {
    return useQuery({
        queryKey: ['chat', chatId],
        queryFn: () => getChatDetails(chatId),
        enabled: !!chatId
    });
}

export const useChatMessages = (chatId, limit = 50, offset = 0) => {
    return useQuery({
        queryKey: ['messages', chatId, limit, offset],
        queryFn: () => getChatMessages({ chatId, limit, offset }),
        enabled: !!chatId,
        refetchInterval: 2000, // Auto-refresh every 2 seconds
        refetchIntervalInBackground: false
    });
}

export const useSendMessage = () => {
    return useMutation({
        mutationFn: sendMessage
    });
}