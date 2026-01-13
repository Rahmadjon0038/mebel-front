import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { registerRequest, extractErrorMessage } from '../utils/auth';

const initialFormState = {
  username: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  password: '',
};

export default function Register({ navigation }) {
  const [form, setForm] = useState(initialFormState);
  const [errorText, setErrorText] = useState('');

  const registerMutation = useMutation({
    mutationFn: registerRequest,
    onSuccess: (payload, variables) => {
      setErrorText('');
      setForm(initialFormState);
      navigation.navigate('Login', {
        username: variables?.username,
        registeredMessage: payload?.message ?? 'Hisob yaratilgan. Iltimos, tizimga kiring.',
      });
    },
    onError: (error) => {
      setErrorText(extractErrorMessage(error, 'Ro\'yxatdan o\'tishda xatolik yuz berdi'));
    },
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    const emptyField = Object.entries(form).find(([, value]) => !value);
    if (emptyField) {
      setErrorText('Iltimos, barcha maydonlarni to\'ldiring');
      return;
    }
    registerMutation.mutate(form);
  };

  const isSubmitting = registerMutation.isPending;
  const isSubmitDisabled = useMemo(
    () => Object.values(form).some((value) => !value) || isSubmitting,
    [form, isSubmitting],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Text style={styles.heading}>Ro'yxatdan o'tish</Text>
          <View style={styles.fieldGroup}>
          <Text style={styles.label}>Foydalanuvchi nomi</Text>
          <TextInput
            style={styles.input}
            value={form.username}
            onChangeText={(text) => handleChange('username', text)}
            placeholder="mijoz_01"
            autoCapitalize="none"
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Ism familiya</Text>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(text) => handleChange('name', text)}
            placeholder="Dilshod Akhmedov"
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Telefon</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(text) => handleChange('phone', text)}
            placeholder="+998901234567"
            keyboardType="phone-pad"
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={form.email}
            onChangeText={(text) => handleChange('email', text)}
            placeholder="dilshod@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Manzil</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={form.address}
            onChangeText={(text) => handleChange('address', text)}
            placeholder="Toshkent sh, Chilonzor"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Parol</Text>
          <TextInput
            style={styles.input}
            value={form.password}
            onChangeText={(text) => handleChange('password', text)}
            placeholder="parol123"
            secureTextEntry
          />
        </View>
        {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
        <TouchableOpacity
          style={[styles.button, isSubmitDisabled && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Ro'yxatdan o'tish</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.linkText}>Hisobingiz bormi? Kirish</Text>
        </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    flexGrow: 1,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#444',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  multilineInput: {
    minHeight: 90,
  },
  button: {
    marginTop: 6,
    backgroundColor: '#111',
    paddingVertical: 12,
    borderRadius: 8,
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
    marginTop: 4,
  },
});
