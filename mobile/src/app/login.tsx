import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

import { useAuth } from '@/contexts/auth-context';

// เปลี่ยน IP ให้ตรงกับเครื่องที่รัน Backend
const API_URL = 'http://172.20.10.2:5000';

export default function LoginScreen() {
  const router = useRouter();

  const { refreshUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('เข้าสู่ระบบไม่สำเร็จ', data.message || 'กรุณาตรวจสอบข้อมูล');
        return;
      }

      await SecureStore.setItemAsync('auth_token', data.token);
      await SecureStore.setItemAsync('auth_user', JSON.stringify(data.user));

      await refreshUser();

      Alert.alert('สำเร็จ', 'เข้าสู่ระบบเรียบร้อยแล้ว', [
        {
          text: 'ตกลง',
          onPress: () => router.replace('/(tabs)'),
        },
      ]);
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        'เชื่อมต่อไม่ได้',
        'ไม่สามารถติดต่อ Backend ได้ กรุณาตรวจสอบว่า Backend กำลังทำงานและ IP ถูกต้อง',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>🚗</Text>
          <Text style={styles.title}>Do Accident</Text>
          <Text style={styles.subtitle}>เข้าสู่ระบบเพื่อใช้งานแผนที่ความเสี่ยงอุบัติเหตุ</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>อีเมล</Text>
          <TextInput
            style={styles.input}
            placeholder="กรอกอีเมลของคุณ"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>รหัสผ่าน</Text>
          <TextInput
            style={styles.input}
            placeholder="กรอกรหัสผ่าน"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.disabledButton]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginButtonText}>เข้าสู่ระบบ</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>ยังไม่มีบัญชีใช่ไหม? </Text>
            <TouchableOpacity onPress={() => router.push('./register')}>
              <Text style={styles.link}>สมัครสมาชิก</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFDF9', // พื้นหลังขาวนวลอบอุ่น (Off-white) สะอาดตา คุมโทนทั้งแอป
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#FFF1EE', // พื้นหลังโลโก้โทนส้มแดงอ่อนๆ
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#E65100',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  logo: {
    fontSize: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#D32F2F', // สีแดงเข้มพรีเมียม หรูหราและเด่นชัด
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 15,
    color: '#78909C',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 24,
    // เงากล่องนุ่มนวล (Soft Shadow สำหรับ iOS และ Android)
    shadowColor: '#FF6F00',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#FFF3E0', // ขอบสีส้มอ่อนมากๆ เพิ่มมิติความสะอาด
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4E342E', // สีน้ำตาลเข้มตัดกับพื้นขาว อ่านง่ายและดูสบายตา
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderWidth: 1.5,
    borderColor: '#FFE0B2', // ขอบช่องกรอกสีส้มเหลืองอ่อน
    borderRadius: 12,
    backgroundColor: '#FFFBF5', // สีพื้นหลังช่องกรอกนุ่มนวล
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#212121',
  },
  loginButton: {
    height: 54,
    backgroundColor: '#FF3D00', // ปุ่มสีส้มแดงสดใส สะดุดตา น่ากด
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#FF3D00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  disabledButton: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  footerText: {
    color: '#78909C',
    fontSize: 14,
  },
  link: {
    color: '#F57C00', // สีส้มทองเด่นชัด ชวนกดสำหรับลิงก์ไปหน้าสมัครสมาชิก
    fontWeight: 'bold',
    fontSize: 14,
  },
});