import * as FileSystem from 'expo-file-system/legacy';
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';

import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as SecureStore from 'expo-secure-store';

import { useAuth } from '@/contexts/auth-context';
import { showAccidentNotification } from '@/services/notifications/accidentNotifications';

const API_URL = 'http://10.0.2.2:5000';

// สีหลักของแอป
const COLORS = {
  orange: '#F97316',
  orangeDark: '#EA580C',
  orangeLight: '#FFF7ED',
  orangeBorder: '#FED7AA',
  white: '#FFFFFF',
  red: '#DC2626',
  yellow: '#FACC15',
  green: '#16A34A',
  text: '#292524',
  gray: '#78716C',
  border: '#E7E5E4',
};

const CATEGORIES = [
  'รถชนรถ',
  'รถชนคน',
  'รถจักรยานยนต์',
  'รถพลิกคว่ำ',
  'น้ำท่วม',
  'เส้นทางถูกปิดกั้น',
  'อื่น ๆ',
];

const SEVERITIES = [
  { label: 'เล็กน้อย', value: 'low', color: '#16a34a' },
  { label: 'ปานกลาง', value: 'medium', color: '#f59e0b' },
  { label: 'รุนแรง', value: 'high', color: '#dc2626' },
];

export default function ReportScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationConfirmed, setLocationConfirmed] = useState(false);

  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [description, setDescription] = useState('');

  const [image, setImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [loadingGPS, setLoadingGPS] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ทดสอบ Local Notification
  const testNotification = async () => {
    try {
      const result = await showAccidentNotification({
        category: 'รถชน',
        description: 'เกิดอุบัติเหตุบริเวณแยกทดสอบ',
        severity: 'high',
      });

      if (!result) {
        Alert.alert(
          'ไม่สามารถแจ้งเตือนได้',
          'กรุณาอนุญาต Notification ในการตั้งค่ามือถือ'
        );
        return;
      }

      Alert.alert(
        'สร้างการแจ้งเตือนแล้ว',
        'ระบบได้ส่งคำสั่งสร้าง Local Notification เรียบร้อยแล้ว'
      );
    } catch (error) {
      console.error('Test notification error:', error);

      Alert.alert(
        'เกิดข้อผิดพลาด',
        'ไม่สามารถแสดงการแจ้งเตือนได้'
      );
    }
  };

  // ตรวจสอบสถานะ Login
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.orange} />
        <Text style={styles.loadingText}>
          กำลังตรวจสอบบัญชี...
        </Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <View style={styles.loginIcon}>
          <Text style={{ fontSize: 35 }}>👤</Text>
        </View>

        <Text style={styles.title}>
          กรุณาเข้าสู่ระบบก่อน
        </Text>

        <Text style={styles.loginDescription}>
          เข้าสู่ระบบเพื่อแจ้งข้อมูลอุบัติเหตุ
        </Text>

        <TouchableOpacity
          style={styles.mainButton}
          onPress={() => router.replace('/login')}
        >
          <Text style={styles.mainButtonText}>
            เข้าสู่ระบบ
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>
            กลับหน้าหลัก
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ขอพิกัด GPS
  const getCurrentLocation = async () => {
    try {
      setLoadingGPS(true);
      setLocationConfirmed(false);

      const permission =
        await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert(
          'ไม่ได้รับอนุญาต',
          'กรุณาอนุญาตให้แอปเข้าถึงตำแหน่ง GPS'
        );
        return;
      }

      const servicesEnabled =
        await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        Alert.alert(
          'ปิดบริการตำแหน่ง',
          'กรุณาเปิด Location ในการตั้งค่าอุปกรณ์'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLatitude(position.coords.latitude);
      setLongitude(position.coords.longitude);

      Alert.alert(
        'ได้รับตำแหน่งแล้ว',
        'กรุณาตรวจสอบพิกัดก่อนกดยืนยันตำแหน่ง'
      );
    } catch (error) {
      console.error('GPS error:', error);

      Alert.alert(
        'รับตำแหน่งไม่สำเร็จ',
        'ไม่สามารถรับตำแหน่ง GPS ได้ กรุณาตรวจสอบการเปิด Location และลองอีกครั้ง'
      );
    } finally {
      setLoadingGPS(false);
    }
  };

  // เลือกรูปภาพจากโทรศัพท์
  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'ไม่ได้รับอนุญาต',
          'กรุณาอนุญาตให้แอปเข้าถึงรูปภาพ'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('ผิดพลาด', 'ไม่สามารถเลือกรูปภาพได้');
    }
  };

  // ถ่ายภาพด้วยกล้อง
  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'ไม่ได้รับอนุญาต',
          'กรุณาอนุญาตให้แอปใช้กล้อง'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('ผิดพลาด', 'ไม่สามารถเปิดกล้องได้');
    }
  };

  // ส่งรายงานไป Backend
  const submitReport = async () => {
    if (latitude === null || longitude === null) {
      Alert.alert(
        'กรุณาระบุตำแหน่ง',
        'กรุณากดรับตำแหน่ง GPS ก่อน'
      );
      return;
    }

    if (!locationConfirmed) {
      Alert.alert(
        'กรุณายืนยันตำแหน่ง',
        'โปรดตรวจสอบและยืนยันพิกัดก่อนส่ง'
      );
      return;
    }

    if (!category) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณาเลือกประเภทอุบัติเหตุ');
      return;
    }

    if (!severity) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณาเลือกระดับความรุนแรง');
      return;
    }

    if (!description.trim()) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณากรอกรายละเอียดเหตุการณ์');
      return;
    }

    if (!image) {
      Alert.alert(
        'กรุณาแนบรูปภาพ',
        'ระบบจำเป็นต้องใช้รูปภาพประกอบรายงาน'
      );
      return;
    }

    try {
      setSubmitting(true);

      const token = await SecureStore.getItemAsync('auth_token');

      if (!token) {
        Alert.alert(
          'กรุณาเข้าสู่ระบบใหม่',
          'ไม่พบข้อมูลการเข้าสู่ระบบ'
        );
        return;
      }

      const filename =
        image.fileName || `accident_${Date.now()}.jpg`;

      const extension = filename.split('.').pop()?.toLowerCase();

      const mimeType =
        image.mimeType ||
        (extension === 'png'
          ? 'image/png'
          : extension === 'webp'
            ? 'image/webp'
            : 'image/jpeg');

      const result = await FileSystem.uploadAsync(
        `${API_URL}/api/accidents/report`,
        image.uri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName: 'image',
          mimeType,
          headers: {
            Authorization: `Bearer ${token}`,
          },
          parameters: {
            latitude: String(latitude),
            longitude: String(longitude),
            category,
            severity,
            description: description.trim(),
            occurred_at: new Date().toISOString(),
          },
        }
      );

      let data: any = {};

      try {
        data = JSON.parse(result.body);
      } catch {
        console.log('Backend response:', result.body);
      }

      if (result.status === 401 || result.status === 403) {
        Alert.alert(
          'Session หมดอายุ',
          'กรุณาเข้าสู่ระบบใหม่'
        );
        return;
      }

      if (result.status < 200 || result.status >= 300) {
        throw new Error(
          data.message ||
          data.error ||
          result.body ||
          `ส่งรายงานไม่สำเร็จ (${result.status})`
        );
      }

      Alert.alert(
        'ส่งรายงานสำเร็จ',
        'ขอบคุณที่ช่วยแจ้งข้อมูลอุบัติเหตุ',
        [
          {
            text: 'ตกลง',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Submit report error:', error);

      Alert.alert(
        'ส่งรายงานไม่สำเร็จ',
        error instanceof Error
          ? error.message
          : 'กรุณาตรวจสอบการเชื่อมต่อ Backend'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backButton}>‹ กลับ</Text>
          </TouchableOpacity>

          <View style={styles.headerIcon}>
            <Text style={styles.headerEmoji}>🚨</Text>
          </View>

          <Text style={styles.headerTitle}>
            แจ้งอุบัติเหตุ
          </Text>

          <Text style={styles.headerSubtitle}>
            ร่วมแจ้งเหตุ เพื่อช่วยเหลือผู้ประสบอุบัติเหตุ
          </Text>
        </View>

        {/* ผู้แจ้ง */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>👤</Text>
            <Text style={styles.sectionTitle}>ผู้แจ้งเหตุ</Text>
          </View>

          <View style={styles.userBox}>
            <Text style={styles.userText}>
              {user.name}
            </Text>
            <Text style={styles.userEmail}>
              {user.email}
            </Text>
          </View>
        </View>

        {/* GPS */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>📍</Text>
            <Text style={styles.sectionTitle}>
              ตำแหน่งที่เกิดอุบัติเหตุ
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            ระบุตำแหน่งปัจจุบันของจุดเกิดเหตุ
          </Text>

          <TouchableOpacity
            style={[
              styles.gpsButton,
              loadingGPS && styles.disabledButton,
            ]}
            onPress={getCurrentLocation}
            disabled={loadingGPS}
          >
            {loadingGPS ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.gpsButtonText}>
                📍 รับตำแหน่ง GPS ปัจจุบัน
              </Text>
            )}
          </TouchableOpacity>

          {latitude !== null && longitude !== null && (
            <View style={styles.coordinateBox}>
              <View style={styles.gpsStatus}>
                <Text style={styles.gpsStatusText}>
                  ✓ ได้รับพิกัด GPS แล้ว
                </Text>
              </View>

              <Text style={styles.coordinateText}>
                Latitude: {latitude.toFixed(6)}
              </Text>

              <Text style={styles.coordinateText}>
                Longitude: {longitude.toFixed(6)}
              </Text>

              <Text style={styles.locationWarning}>
                ⚠️ โปรดตรวจสอบว่าพิกัดตรงกับจุดเกิดเหตุ
              </Text>

              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  locationConfirmed && styles.confirmedButton,
                ]}
                onPress={() =>
                  setLocationConfirmed(!locationConfirmed)
                }
              >
                <Text style={styles.confirmButtonText}>
                  {locationConfirmed
                    ? '✓ ยืนยันตำแหน่งแล้ว (กดเพื่อยกเลิก)'
                    : 'ยืนยันว่าตำแหน่งถูกต้อง'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ประเภทอุบัติเหตุ */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>🚗</Text>
            <Text style={styles.sectionTitle}>
              ประเภทอุบัติเหตุ *
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            เลือกประเภทเหตุการณ์ที่พบ
          </Text>

          <View style={styles.optionContainer}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.optionButton,
                  category === item && styles.selectedOption,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.optionText,
                    category === item && styles.selectedOptionText,
                  ]}
                >
                  {category === item ? '✓ ' : ''}
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ระดับความรุนแรง */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>⚠️</Text>
            <Text style={styles.sectionTitle}>
              ระดับความรุนแรง *
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            โปรดเลือกระดับความรุนแรงของอุบัติเหตุ
          </Text>

          <View style={styles.severityContainer}>
            {SEVERITIES.map((item) => (
              <TouchableOpacity
                key={item.value}
                style={[
                  styles.severityButton,
                  {
                    borderColor: item.color,
                    backgroundColor:
                      severity === item.value
                        ? item.color
                        : '#FFFFFF',
                  },
                ]}
                onPress={() => setSeverity(item.value)}
              >
                <Text
                  style={[
                    styles.severityText,
                    {
                      color:
                        severity === item.value
                          ? '#FFFFFF'
                          : item.color,
                    },
                  ]}
                >
                  {severity === item.value ? '✓ ' : ''}
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* รายละเอียด */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>📝</Text>
            <Text style={styles.sectionTitle}>
              รายละเอียดเหตุการณ์ *
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            อธิบายเหตุการณ์และข้อมูลที่เป็นประโยชน์
          </Text>

          <TextInput
            style={styles.textArea}
            placeholder="เช่น รถยนต์ชนกับรถจักรยานยนต์ มีผู้บาดเจ็บ..."
            placeholderTextColor="#A8A29E"
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
          />

          <Text style={styles.characterHint}>
            กรุณาให้รายละเอียดที่ชัดเจน
          </Text>
        </View>

        {/* รูปภาพ */}
        <View style={styles.section}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionIcon}>📷</Text>
            <Text style={styles.sectionTitle}>
              รูปภาพประกอบ *
            </Text>
          </View>

          <Text style={styles.sectionDescription}>
            เพิ่มรูปภาพเพื่อให้เจ้าหน้าที่เข้าใจสถานการณ์ได้ดียิ่งขึ้น
          </Text>

          <View style={styles.imageButtonContainer}>
            <TouchableOpacity
              style={styles.imageButton}
              onPress={takePhoto}
            >
              <Text style={styles.imageButtonEmoji}>📸</Text>
              <Text style={styles.imageButtonText}>
                ถ่ายภาพ
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.imageButton}
              onPress={pickImage}
            >
              <Text style={styles.imageButtonEmoji}>🖼️</Text>
              <Text style={styles.imageButtonText}>
                เลือกรูป
              </Text>
            </TouchableOpacity>
          </View>

          {image && (
            <View style={styles.previewContainer}>
              <Image
                source={{ uri: image.uri }}
                style={styles.previewImage}
                resizeMode="cover"
              />

              <View style={styles.imageInfo}>
                <Text style={styles.imageName} numberOfLines={1}>
                  {image.fileName || 'รูปภาพที่แนบ'}
                </Text>

                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => setImage(null)}
                >
                  <Text style={styles.removeImageText}>
                    ลบรูปภาพ
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.hintBox}>
            <Text style={styles.hint}>
              💡 กรุณาถ่ายภาพจากบริเวณที่ปลอดภัยเท่านั้น
            </Text>
          </View>
        </View>

        {/* ปุ่มทดสอบ Notification */}
        <TouchableOpacity
          style={styles.testNotificationButton}
          onPress={testNotification}
        >
          <Text style={styles.testNotificationButtonText}>
            🔔 ทดสอบการแจ้งเตือน
          </Text>
        </TouchableOpacity>

        {/* ส่งรายงาน */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            submitting && styles.disabledButton,
          ]}
          onPress={submitReport}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>
              🚨 ส่งรายงานอุบัติเหตุ
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footerText}>
          * กรุณาตรวจสอบข้อมูลก่อนส่งรายงาน
        </Text>
      </ScrollView>
    </View>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },

  scrollContent: {
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FFF7ED',
  },

  loadingText: {
    marginTop: 12,
    color: '#78716C',
  },

  loginIcon: {
    width: 75,
    height: 75,
    borderRadius: 25,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },

  loginDescription: {
    fontSize: 14,
    color: '#78716C',
    marginBottom: 20,
  },

  header: {
    backgroundColor: '#F97316',
    paddingTop: 55,
    paddingBottom: 30,
    paddingHorizontal: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  backButton: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 20,
  },

  headerIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  headerEmoji: {
    fontSize: 32,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#FFF7ED',
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#292524',
  },

  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FFEDD5',
    shadowColor: '#9A3412',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 9,
  },

  sectionIcon: {
    fontSize: 19,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#292524',
    flex: 1,
  },

  sectionDescription: {
    fontSize: 13,
    color: '#A8A29E',
    marginTop: -5,
    marginBottom: 14,
    lineHeight: 20,
  },

  userBox: {
    backgroundColor: '#FFF7ED',
    padding: 13,
    borderRadius: 11,
    borderLeftWidth: 4,
    borderLeftColor: '#F97316',
  },

  userText: {
    fontSize: 15,
    color: '#292524',
    fontWeight: 'bold',
  },

  userEmail: {
    fontSize: 13,
    color: '#78716C',
    marginTop: 4,
  },

  gpsButton: {
    backgroundColor: '#F97316',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },

  gpsButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  coordinateBox: {
    backgroundColor: '#FFF7ED',
    padding: 14,
    borderRadius: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  gpsStatus: {
    backgroundColor: '#DCFCE7',
    padding: 8,
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },

  gpsStatusText: {
    color: '#15803D',
    fontSize: 12,
    fontWeight: 'bold',
  },

  coordinateText: {
    fontSize: 14,
    color: '#44403C',
    marginBottom: 7,
    fontWeight: '500',
  },

  locationWarning: {
    color: '#B45309',
    fontSize: 13,
    marginTop: 8,
    marginBottom: 12,
    lineHeight: 20,
  },

  confirmButton: {
    backgroundColor: '#FACC15',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },

  confirmedButton: {
    backgroundColor: '#16A34A',
  },

  confirmButtonText: {
    color: '#422006',
    fontWeight: 'bold',
    fontSize: 14,
  },

  optionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  optionButton: {
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: '#FFFAF5',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
  },

  selectedOption: {
    backgroundColor: '#F97316',
    borderColor: '#F97316',
  },

  optionText: {
    color: '#57534E',
    fontSize: 14,
    fontWeight: '500',
  },

  selectedOptionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  severityContainer: {
    flexDirection: 'row',
    gap: 9,
  },

  severityButton: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },

  severityText: {
    fontSize: 13,
    fontWeight: 'bold',
  },

  textArea: {
    borderWidth: 1,
    borderColor: '#E7E5E4',
    borderRadius: 12,
    padding: 14,
    minHeight: 130,
    fontSize: 15,
    backgroundColor: '#FFFAF5',
    color: '#292524',
    lineHeight: 22,
  },

  characterHint: {
    fontSize: 12,
    color: '#A8A29E',
    marginTop: 8,
  },

  imageButtonContainer: {
    flexDirection: 'row',
    gap: 10,
  },

  imageButton: {
    flex: 1,
    backgroundColor: '#FFF1E6',
    borderWidth: 1,
    borderColor: '#FDBA74',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  imageButtonEmoji: {
    fontSize: 25,
    marginBottom: 7,
  },

  imageButtonText: {
    color: '#C2410C',
    fontWeight: 'bold',
    fontSize: 14,
  },

  previewContainer: {
    marginTop: 16,
    backgroundColor: '#FFF7ED',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },

  previewImage: {
    width: '100%',
    height: 210,
    borderRadius: 10,
  },

  imageInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },

  imageName: {
    flex: 1,
    fontSize: 12,
    color: '#78716C',
    marginRight: 8,
  },

  removeImageButton: {
    padding: 8,
  },

  removeImageText: {
    color: '#DC2626',
    fontWeight: 'bold',
    fontSize: 13,
  },

  hintBox: {
    backgroundColor: '#FFFBEB',
    padding: 11,
    borderRadius: 9,
    marginTop: 13,
    borderLeftWidth: 3,
    borderLeftColor: '#FACC15',
  },

  hint: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 19,
  },

  // Style ปุ่มทดสอบ Notification
  testNotificationButton: {
    backgroundColor: '#16A34A',
    marginHorizontal: 16,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },

  testNotificationButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  submitButton: {
    backgroundColor: '#DC2626',
    marginHorizontal: 16,
    marginTop: 24,
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: '#DC2626',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.18,
    shadowRadius: 7,
    elevation: 4,
  },

  disabledButton: {
    opacity: 0.6,
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

  mainButton: {
    backgroundColor: '#F97316',
    padding: 15,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },

  mainButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },

  backText: {
    marginTop: 20,
    color: '#EA580C',
    fontWeight: '600',
  },

  footerText: {
    textAlign: 'center',
    color: '#A8A29E',
    fontSize: 12,
    marginTop: 16,
    marginHorizontal: 20,
  },
});
