import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';

export default function AddUserScreen() {
  const router = useRouter();
  const [savePressed, setSavePressed] = useState(false);
  const [cancelPressed, setCancelPressed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    contactInfo: '',
  });

  const roles = ['Manager', 'Chef', 'Waiter', 'Cashier', 'Delivery'];

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';

    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    if (!formData.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    if (!formData.role) newErrors.role = 'Please select a role';
    if (!formData.contactInfo.trim()) newErrors.contactInfo = 'Contact information is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors in the form');
      return;
    }

    setIsLoading(true);

    try {
      // Updated to match Metro's IP address
      const API_URL = 'http:///192.168.55::3000';

      
      // Try /api/users first (most common setup)
      const endpoint = `${API_URL}/api/users`;
      
      console.log('📡 Attempting to connect to:', endpoint);
      console.log('📦 Sending data:', {
        fullname: formData.fullName,
        email: formData.email,
        role: formData.role,
        contact_info: formData.contactInfo,
      });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          fullname: formData.fullName,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          contact_info: formData.contactInfo,
        }),
      });

      console.log('✅ Response status:', response.status);
      const data = await response.json();
      console.log('📥 Response data:', data);

      // If /api/users returns 404, try /users instead
      if (response.status === 404) {
        console.log('⚠️ /api/users not found, trying /users...');
        
        const fallbackResponse = await fetch(`${API_URL}/users`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            fullname: formData.fullName,
            email: formData.email,
            password: formData.password,
            role: formData.role,
            contact_info: formData.contactInfo,
          }),
        });

        const fallbackData = await fallbackResponse.json();
        console.log('📥 Fallback response:', fallbackData);

        if (!fallbackResponse.ok) {
          throw new Error(fallbackData.message || `Server error: ${fallbackResponse.status}`);
        }

        Alert.alert('Success', 'User added successfully!', [
          { text: 'OK', onPress: () => router.back() },
        ]);
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || `Server error: ${response.status}`);
      }

      Alert.alert('Success', 'User added successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
      
    } catch (error) {
      console.error('❌ Error details:', error);
      
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert(
          'Connection Failed', 
          'Cannot connect to server. Please check:\n\n' +
          '• Backend server is running on port 3000\n' +
          '• Phone and computer on same WiFi\n' +
          '• Firewall allows port 3000\n' +
          '• API URL: http://192.168.94.144:3000'
        );
      } else {
        Alert.alert(
          'Error', 
          error instanceof Error ? error.message : 'Failed to add user'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <SafeAreaView edges={['top']} style={styles.stickyHeader}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.title}>Add New User</Text>
          <View style={{ width: 24 }} />
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.formContainer}>
          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={[styles.input, errors.fullName && styles.inputError]}
              placeholder="Enter full name"
              value={formData.fullName}
              onChangeText={text => handleInputChange('fullName', text)}
              editable={!isLoading}
            />
            {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email Address</Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="Enter email address"
              keyboardType="email-address"
              autoCapitalize="none"
              value={formData.email}
              onChangeText={text => handleInputChange('email', text)}
              editable={!isLoading}
            />
            {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <TextInput
              style={[styles.input, errors.password && styles.inputError]}
              placeholder="Enter password"
              secureTextEntry
              value={formData.password}
              onChangeText={text => handleInputChange('password', text)}
              editable={!isLoading}
            />
            {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <TextInput
              style={[styles.input, errors.confirmPassword && styles.inputError]}
              placeholder="Confirm password"
              secureTextEntry
              value={formData.confirmPassword}
              onChangeText={text => handleInputChange('confirmPassword', text)}
              editable={!isLoading}
            />
            {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
          </View>

          {/* Role */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Role</Text>
            <View style={styles.roleContainer}>
              {roles.map(role => (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.roleButton,
                    formData.role === role && styles.roleButtonSelected,
                    isLoading && styles.disabledButton,
                  ]}
                  onPress={() => handleInputChange('role', role)}
                  disabled={isLoading}
                >
                  <Text
                    style={[
                      styles.roleButtonText,
                      formData.role === role && styles.roleButtonTextSelected,
                    ]}
                  >
                    {role}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.role && <Text style={styles.errorText}>{errors.role}</Text>}
          </View>

          {/* Contact Info */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Contact Information</Text>
            <TextInput
              style={[styles.input, errors.contactInfo && styles.inputError]}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
              value={formData.contactInfo}
              onChangeText={text => handleInputChange('contactInfo', text)}
              editable={!isLoading}
            />
            {errors.contactInfo && <Text style={styles.errorText}>{errors.contactInfo}</Text>}
          </View>

          {/* Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.cancelButton, cancelPressed && styles.cancelButtonPressed, isLoading && styles.disabledButton]}
              onPress={() => router.back()}
              onPressIn={() => setCancelPressed(true)}
              onPressOut={() => setCancelPressed(false)}
              disabled={isLoading}
            >
              <Text style={[styles.cancelButtonText, cancelPressed && styles.cancelButtonTextPressed]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveButton, savePressed && styles.saveButtonPressed, isLoading && styles.disabledButton]}
              onPress={handleSubmit}
              onPressIn={() => setSavePressed(true)}
              onPressOut={() => setSavePressed(false)}
              disabled={isLoading}
            >
              <Text style={[styles.saveButtonText, savePressed && styles.saveButtonTextPressed]}>
                {isLoading ? 'Adding...' : 'Save User'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  stickyHeader: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    zIndex: 1000,
  },
  headerContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: { padding: 4 },
  title: { fontSize: 18, fontWeight: '600', color: '#000', textAlign: 'center' },
  scrollContent: { flexGrow: 1, paddingBottom: 80 },
  formContainer: { padding: 20 },
  inputGroup: { marginBottom: 24 },
  inputLabel: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 14, fontSize: 14 },
  inputError: { borderColor: '#ef4444' },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4 },
  roleContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleButton: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8 },
  roleButtonSelected: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  roleButtonText: { fontSize: 13, color: '#666', fontWeight: '500' },
  roleButtonTextSelected: { color: '#fff' },
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 32, gap: 12 },
  cancelButton: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 16, alignItems: 'center' },
  cancelButtonPressed: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  cancelButtonText: { fontSize: 16, fontWeight: '600', color: '#666' },
  cancelButtonTextPressed: { color: '#fff' },
  saveButton: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#3b82f6', borderRadius: 8, padding: 16, alignItems: 'center' },
  saveButtonPressed: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  saveButtonText: { fontSize: 16, fontWeight: '600', color: '#3b82f6' },
  saveButtonTextPressed: { color: '#fff' },
  disabledButton: { opacity: 0.5 },
  bottomPadding: { height: 80 },
});