import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../constants/api';

// Must match backend allowedRoles array exactly (lowercase)
const ROLES = ['manager', 'chef', 'waiter', 'cashier', 'delivery', 'driver', 'staff', 'admin'];

export default function AddUserScreen() {
  const router = useRouter();
  const [isLoading,    setIsLoading]    = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [errors,       setErrors]       = useState<Record<string, string>>({});

  // ✅ Field names match backend exactly: fullname, email, password, role, contact_info
  const [formData, setFormData] = useState({
    fullname:        '',
    email:           '',
    password:        '',
    confirmPassword: '',  // only used for client-side validation, NOT sent to backend
    role:            '',
    contact_info:    '',
  });

  // ── Field updater ──────────────────────────────────────────────────────────
  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: Record<string, string> = {};

    if (!formData.fullname.trim())
      e.fullname = 'Full name is required';

    if (!formData.email.trim())
      e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      e.email = 'Enter a valid email address';

    if (!formData.password)
      e.password = 'Password is required';
    else if (formData.password.trim().length < 6)
      e.password = 'Password must be at least 6 characters';

    // ✅ Compare trimmed values — prevents invisible whitespace false mismatch
    if (!formData.confirmPassword)
      e.confirmPassword = 'Please confirm your password';
    else if (formData.password.trim() !== formData.confirmPassword.trim())
      e.confirmPassword = 'Passwords do not match';

    if (!formData.role)
      e.role = 'Please select a role';

    if (!formData.contact_info.trim())
      e.contact_info = 'Contact information is required';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      // ✅ Correct endpoint: /api/users/register (not /api/users)
      const response = await fetch(`${API_URL}/api/users/register`, {
        method:  'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept':       'application/json',
        },
        // ✅ trim() on all text fields — root cause of password mismatch
        // ✅ confirmPassword is NOT sent — backend doesn't need it
        body: JSON.stringify({
          fullname:     formData.fullname.trim(),
          email:        formData.email.trim().toLowerCase(),
          password:     formData.password.trim(),
          role:         formData.role,
          contact_info: formData.contact_info.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Shows server message directly e.g. "Email address already in use."
        Alert.alert('Error', data.message || `Server error: ${response.status}`);
        return;
      }

      Alert.alert('Success', 'User added successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);

    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert(
          'Connection Failed',
          `Cannot connect to server.\n\nCheck:\n• Backend running on port 3000\n• Same WiFi network\n• Firewall allows port 3000\n• API URL: ${API_URL}`,
        );
      } else {
        Alert.alert('Error', error instanceof Error ? error.message : 'Failed to add user');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── UI ─────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <SafeAreaView edges={['top']} style={styles.stickyHeader}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.title}>Add New User</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.formContainer}>

          {/* ── Full Name ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Full Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, errors.fullname && styles.inputError]}
              placeholder="e.g. John Doe"
              placeholderTextColor="#aaa"
              value={formData.fullname}
              onChangeText={v => handleChange('fullname', v)}
              autoCapitalize="words"
              editable={!isLoading}
            />
            {errors.fullname ? <Text style={styles.errorText}>{errors.fullname}</Text> : null}
          </View>

          {/* ── Email ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Email Address <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder="e.g. john@example.com"
              placeholderTextColor="#aaa"
              keyboardType="email-address"
              autoCapitalize="none"
              value={formData.email}
              onChangeText={v => handleChange('email', v)}
              editable={!isLoading}
            />
            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
          </View>

          {/* ── Password ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Password <Text style={styles.required}>*</Text>
            </Text>
            <View style={[styles.inputRow, errors.password && styles.inputError]}>
              <TextInput
                style={styles.inputFlex}
                placeholder="Min. 6 characters"
                placeholderTextColor="#aaa"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                value={formData.password}
                onChangeText={v => handleChange('password', v)}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(s => !s)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18} color="#888"
                />
              </TouchableOpacity>
            </View>
            {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
          </View>

          {/* ── Confirm Password ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Confirm Password <Text style={styles.required}>*</Text>
            </Text>
            <View style={[styles.inputRow, errors.confirmPassword && styles.inputError]}>
              <TextInput
                style={styles.inputFlex}
                placeholder="Re-enter password"
                placeholderTextColor="#aaa"
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                value={formData.confirmPassword}
                onChangeText={v => handleChange('confirmPassword', v)}
                editable={!isLoading}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(s => !s)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                  size={18} color="#888"
                />
              </TouchableOpacity>
            </View>
            {errors.confirmPassword
              ? <Text style={styles.errorText}>{errors.confirmPassword}</Text>
              : null}
          </View>

          {/* ── Role ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Role <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.roleContainer}>
              {ROLES.map(role => {
                const selected = formData.role === role;
                return (
                  <TouchableOpacity
                    key={role}
                    style={[
                      styles.roleButton,
                      selected      && styles.roleButtonSelected,
                      isLoading     && styles.disabledButton,
                    ]}
                    onPress={() => handleChange('role', role)}
                    disabled={isLoading}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.roleButtonText, selected && styles.roleButtonTextSelected]}>
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {errors.role ? <Text style={styles.errorText}>{errors.role}</Text> : null}
          </View>

          {/* ── Contact Info ── */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Contact Information <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, errors.contact_info && styles.inputError]}
              placeholder="e.g. +265 999 123 456"
              placeholderTextColor="#aaa"
              keyboardType="phone-pad"
              value={formData.contact_info}
              onChangeText={v => handleChange('contact_info', v)}
              editable={!isLoading}
            />
            {errors.contact_info
              ? <Text style={styles.errorText}>{errors.contact_info}</Text>
              : null}
          </View>

          {/* ── Buttons ── */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.cancelButton, isLoading && styles.disabledButton]}
              onPress={() => router.back()}
              disabled={isLoading}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveButton, isLoading && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.saveButtonText}>Save User</Text>
              }
            </TouchableOpacity>
          </View>

        </View>
        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
// Color scheme: pure black / white / grayscale only (no accent colors).
// Error states still use red since that's a semantic/functional color
// (validation feedback), not a brand accent — flag if you'd like that
// changed to black/gray too.
const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#fff' },
  stickyHeader: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    zIndex: 1000,
  },
  headerContent: {
    paddingHorizontal: 16, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backButton: { padding: 4 },
  title:      { fontSize: 18, fontWeight: '700', color: '#000' },

  scrollContent: { flexGrow: 1 },
  formContainer: { padding: 20 },

  inputGroup: { marginBottom: 22 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#222', marginBottom: 8 },
  required:   { color: '#000' },

  input: {
    backgroundColor: '#fafafa', borderWidth: 1, borderColor: '#e0e0e0',
    borderRadius: 8, padding: 14, fontSize: 14, color: '#111',
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fafafa', borderWidth: 1, borderColor: '#e0e0e0',
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12,
  },
  inputFlex:  { flex: 1, fontSize: 14, color: '#111', padding: 0 },
  inputError: { borderColor: '#ef4444', backgroundColor: '#fff5f5' },
  errorText:  { color: '#ef4444', fontSize: 12, marginTop: 5 },

  roleContainer:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleButton:             { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8 },
  roleButtonSelected:     { backgroundColor: '#000', borderColor: '#000' },
  roleButtonText:         { fontSize: 13, color: '#555', fontWeight: '500' },
  roleButtonTextSelected: { color: '#fff', fontWeight: '700' },

  actionButtons:    { flexDirection: 'row', gap: 12, marginTop: 32 },
  cancelButton:     { flex: 1, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 16, alignItems: 'center', backgroundColor: '#fff' },
  cancelButtonText: { fontSize: 15, fontWeight: '600', color: '#555' },
  saveButton:       { flex: 1, backgroundColor: '#000', borderRadius: 8, padding: 16, alignItems: 'center' },
  saveButtonText:   { fontSize: 15, fontWeight: '700', color: '#fff' },
  disabledButton:   { opacity: 0.5 },
});