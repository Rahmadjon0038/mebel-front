import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useState } from 'react';
import { useRegister, useLogin } from '../hooks/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Home from './Home';

export default function Register() {
    const [isRegister, setIsRegister] = useState(true);
    const [user, setUser] = useState(null);
    const registerMutation = useRegister();
    const loginMutation = useLogin();

    // Register form states
    const [username, setUsername] = useState('');
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');

    // Login form states
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    const handleRegister = () => {
        const registerData = {
            username,
            name,
            phone,
            password
        };
        console.log('Register:', registerData);
        
        registerMutation.mutate(registerData, {
            onSuccess: (data) => {
                console.log('Success:', data);
                Alert.alert('Success', data.message || 'Muvaffaqiyatli ro\'yxatdan o\'tdingiz!');
                // Switch to login form
                setIsRegister(false);
            },
            onError: (err) => {
                console.log('Error:', err);
                Alert.alert('Xato', err.response?.data?.message || 'Ro\'yxatdan o\'tishda xatolik yuz berdi');
            }
        })
    };

    const handleLogin = () => {
        const loginData = {
            username: loginUsername,
            password: loginPassword
        };
        console.log('Login:', loginData);
        
        loginMutation.mutate(loginData, {
            onSuccess: async (data) => {
                console.log('Login Success:', data);
                
                // Save token to AsyncStorage
                if (data.data && data.data.token) {
                    await AsyncStorage.setItem('token', data.data.token);
                    await AsyncStorage.setItem('user', JSON.stringify(data.data.user));
                    
                    // Set user state to show home screen
                    setUser(data.data.user);
                    
                    Alert.alert('Success', data.message || 'Tizimga muvaffaqiyatli kirdingiz!');
                }
            },
            onError: (err) => {
                console.log('Login Error:', err);
                Alert.alert('Xato', err.response?.data?.message || 'Login qilishda xatolik yuz berdi');
            }
        })
    };

    // If user is logged in, show Home screen
    if (user) {
        return <Home user={user} setUser={setUser} />;
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
            <ScrollView 
                contentContainerStyle={styles.scrollContainer}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.formContainer}>
                    <Text style={styles.title}>{isRegister ? 'Register' : 'Login'}</Text>

                    {isRegister ? (
                        // Register Form
                        <View style={styles.form}>
                            <TextInput
                                style={styles.input}
                                placeholder="Username"
                                value={username}
                                onChangeText={setUsername}
                                autoCapitalize="none"
                            />

                            <TextInput
                                style={styles.input}
                                placeholder="Name"
                                value={name}
                                onChangeText={setName}
                            />

                            <TextInput
                                style={styles.input}
                                placeholder="Phone (+998901234567)"
                                value={phone}
                                onChangeText={setPhone}
                                keyboardType="phone-pad"
                            />

                            <TextInput
                                style={styles.input}
                                placeholder="Password"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                            />

                            <TouchableOpacity
                                style={[styles.button, registerMutation.isPending && styles.buttonDisabled]}
                                onPress={handleRegister}
                                disabled={registerMutation.isPending}
                            >
                                <Text style={styles.buttonText}>
                                    {registerMutation.isPending ? 'Loading...' : 'Register'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => setIsRegister(false)}>
                                <Text style={styles.switchText}>
                                    Already have an account? Login
                                </Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        // Login Form
                        <View style={styles.form}>
                            <TextInput
                                style={styles.input}
                                placeholder="Username"
                                value={loginUsername}
                                onChangeText={setLoginUsername}
                                autoCapitalize="none"
                            />

                            <TextInput
                                style={styles.input}
                                placeholder="Password"
                                value={loginPassword}
                                onChangeText={setLoginPassword}
                                secureTextEntry
                            />

                            <TouchableOpacity
                                style={[styles.button, loginMutation.isPending && styles.buttonDisabled]}
                                onPress={handleLogin}
                                disabled={loginMutation.isPending}
                            >
                                <Text style={styles.buttonText}>
                                    {loginMutation.isPending ? 'Loading...' : 'Login'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => setIsRegister(true)}>
                                <Text style={styles.switchText}>
                                    Don't have an account? Register
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    scrollContainer: {
        flexGrow: 1,
        justifyContent: 'center',
    },
    formContainer: {
        padding: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 30,
        textAlign: 'center',
        color: '#333',
    },
    form: {
        width: '100%',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 15,
        marginBottom: 15,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
    },
    button: {
        backgroundColor: '#007AFF',
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    buttonDisabled: {
        backgroundColor: '#999',
        opacity: 0.6,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    switchText: {
        textAlign: 'center',
        color: '#007AFF',
        fontSize: 16,
        marginTop: 10,
    },
});
