import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { loginRequest, normalizeAuthPayload, extractErrorMessage } from '../utils/auth';
import { useAuth } from '../hooks/Auth';

export default function Login({ navigation, route }) {
  const { setAuthState } = useAuth();
  const initialUsername = route?.params?.username ?? '';
  const [form, setForm] = useState({ username: initialUsername, password: '' });
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (route?.params?.username) {
      setForm((prev) => ({ ...prev, username: route.params.username }));
    }
  }, [route?.params?.username]);

  const successText = useMemo(() => route?.params?.registeredMessage ?? '', [route?.params?.registeredMessage]);

  const loginMutation = useMutation({
    mutationFn: loginRequest,
    onSuccess: async (payload) => {
      setErrorText('');
      await setAuthState(normalizeAuthPayload(payload));
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    },
    onError: (error) => {
      setErrorText(extractErrorMessage(error, 'Tizimga kirishda xatolik yuz berdi'));
    },
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!form.username || !form.password) {
      setErrorText('Iltimos, barcha maydonlarni to\'ldiring');
      return;
    }
    loginMutation.mutate(form);
  };

  const isSubmitting = loginMutation.isPending;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.heading}>Tizimga kirish</Text>
        {successText ? <Text style={styles.success}>{successText}</Text> : null}
        <TextInput
          placeholder="Login"
          value={form.username}
          onChangeText={(text) => handleChange('username', text)}
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextInput
          placeholder="Parol"
          value={form.password}
          onChangeText={(text) => handleChange('password', text)}
          style={styles.input}
          secureTextEntry
        />
        {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
        <TouchableOpacity
          style={[styles.button, (isSubmitting || !form.username || !form.password) && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting || !form.username || !form.password}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Kirish</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Register')}>
          <Text style={styles.linkText}>Hisobingiz yo'qmi? Ro'yxatdan o'ting</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: '#fafafa',
    marginBottom: 12,
  },
  button: {
    marginTop: 8,
    backgroundColor: '#111',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    marginTop: 12,
    alignItems: 'center',
  },
  linkText: {
    color: '#3b82f6',
    fontSize: 15,
    fontWeight: '500',
  },
  error: {
    color: '#dc2626',
    textAlign: 'center',
  },
  success: {
    color: '#16a34a',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 12,
  },
});
