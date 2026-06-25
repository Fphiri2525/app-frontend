import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../constants/api';

export default function LandingScreen() {
  const router = useRouter();
  const [view, setView] = useState<'landing' | 'login' | 'register'>('landing');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSuccessNotification, setShowSuccessNotification] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const showLoginSuccess = (userName: string, role: string) => {
    setSuccessMessage(`Welcome back, ${userName}!`);
    setShowSuccessNotification(true);
    setTimeout(() => setShowSuccessNotification(false), 3000);
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === 'email') setEmail(value);
    else if (field === 'password') setPassword(value);
    else if (field === 'confirmPassword') setConfirmPassword(value);
    else if (field === 'fullName') setFullName(value);
    else if (field === 'contactInfo') setContactInfo(value);
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateRegistrationForm = () => {
    const newErrors: Record<string, string> = {};
    if (!fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Email is invalid';
    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (!confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
    else if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (!contactInfo.trim()) newErrors.contactInfo = 'Contact information is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const responseText = await response.text();
      let data;
      try { data = JSON.parse(responseText); } catch { throw new Error('Invalid response from server'); }
      if (!response.ok) throw new Error(data.message || `Login failed with status: ${response.status}`);
      if (data.success && data.data) {
        await AsyncStorage.setItem('userData', JSON.stringify(data.data));
        showLoginSuccess(data.data.fullname, data.data.role);
        setTimeout(() => navigateBasedOnRole(data.data.role), 1000);
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert('Connection Failed', `Cannot connect to server.\n\n• Ensure backend is running on port 3000\n• Phone and PC must be on same WiFi\n• API: ${API_URL}`);
      } else {
        Alert.alert('Login Error', error instanceof Error ? error.message : 'Failed to login. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── FIXED: customer route now correctly targets the (customer) group's
  // Dashboard screen — was previously '/(customer/Dashboard)' which Expo
  // Router parsed as a route group literally named "customer/Dashboard"
  // (hence "unmatched route"). Parentheses should wrap ONLY the group name.
  const navigateBasedOnRole = (role: string) => {
    const userRole = role.toLowerCase();
    switch (userRole) {
      case 'manager':
      case 'admin':
        router.replace('/(tabs)/DashBoard' as any);
        break;
      case 'customer':
        router.replace('/(customer)/Dashboard' as any);
        break;
      case 'delivery':
      case 'driver':
      case 'waiter':
        router.replace('/delivery/dashboard' as any);
        break;
      case 'chef':
        router.replace('/chelf/DashBoard' as any);
        break;
      case 'cashier':
      case 'staff':
        router.replace('/(staff)' as any);
        break;
      default:
        router.replace('/(customer)' as any);
        break;
    }
  };

  const handleRegister = async () => {
    if (!validateRegistrationForm()) {
      Alert.alert('Validation Error', 'Please fix the errors in the form');
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ fullname: fullName, email, password, role: 'Customer', contact_info: contactInfo }),
      });
      const responseText = await response.text();
      let data;
      try { data = JSON.parse(responseText); } catch { throw new Error('Invalid response from server'); }
      if (!response.ok) throw new Error(data.message || `Server error: ${response.status}`);
      Alert.alert('Account Created', 'Welcome to La Criso Eatery! Please sign in.', [
        {
          text: 'Sign In',
          onPress: () => {
            setView('login');
            setFullName(''); setEmail(''); setPassword(''); setConfirmPassword(''); setContactInfo(''); setErrors({});
          },
        },
      ]);
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert('Connection Failed', `Cannot connect to server.\n\n• Ensure backend is running on port 3000\n• Phone and PC must be on same WiFi\n• API: ${API_URL}`);
      } else {
        Alert.alert('Registration Error', error instanceof Error ? error.message : 'Failed to create account. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderLanding = () => (
    <View style={styles.content}>
      {/* Icon */}
      <View style={styles.iconBackground}>
        <Ionicons name="restaurant" size={52} color="#fff" />
      </View>

      {/* Brand name */}
      <Text style={styles.appName}>La Criso Eatery</Text>
      <View style={styles.dividerAccent} />

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.primaryButton} onPress={() => setView('login')} activeOpacity={0.85}>
          <Text style={styles.primaryButtonText}>Sign In</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={() => setView('register')} activeOpacity={0.85}>
          <Text style={styles.secondaryButtonText}>Create Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderLogin = () => (
    <View style={styles.formContainer}>
      <TouchableOpacity style={styles.backButton} onPress={() => setView('landing')} activeOpacity={0.7}>
        <Ionicons name="arrow-back" size={22} color="#1565C0" />
      </TouchableOpacity>

      <View style={styles.formHeader}>
        <Text style={styles.formTitle}>Sign In</Text>
        <Text style={styles.formSubtitle}>Access your La Criso Eatery account</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email Address</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#90CAF9"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#90CAF9"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.forgotPassword}>
          <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.disabledButton]}
          onPress={handleLogin}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryButtonText}>{isLoading ? 'Signing In...' : 'Sign In'}</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.switchButton} onPress={() => setView('register')} activeOpacity={0.7}>
          <Text style={styles.switchButtonText}>
            Don't have an account?{'  '}
            <Text style={styles.linkText}>Create one</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRegister = () => (
    <View style={styles.formContainer}>
      <TouchableOpacity style={styles.backButton} onPress={() => setView('landing')} activeOpacity={0.7}>
        <Ionicons name="arrow-back" size={22} color="#1565C0" />
      </TouchableOpacity>

      <View style={styles.formHeader}>
        <Text style={styles.formTitle}>Create Account</Text>
        <Text style={styles.formSubtitle}>Join La Criso Eatery</Text>
      </View>

      <View style={styles.form}>
        {[
          { field: 'fullName', label: 'Full Name', placeholder: 'John Banda', icon: 'person-outline', keyboardType: 'default', secure: false, value: fullName },
          { field: 'email', label: 'Email Address', placeholder: 'you@example.com', icon: 'mail-outline', keyboardType: 'email-address', secure: false, value: email },
          { field: 'contactInfo', label: 'Contact Number', placeholder: '+265 99 000 0000', icon: 'call-outline', keyboardType: 'phone-pad', secure: false, value: contactInfo },
          { field: 'password', label: 'Password', placeholder: 'Create a strong password', icon: 'lock-closed-outline', keyboardType: 'default', secure: true, value: password },
          { field: 'confirmPassword', label: 'Confirm Password', placeholder: 'Confirm your password', icon: 'lock-closed-outline', keyboardType: 'default', secure: true, value: confirmPassword },
        ].map(({ field, label, placeholder, icon, keyboardType, secure, value }) => (
          <View style={styles.inputGroup} key={field}>
            <Text style={styles.inputLabel}>{label}</Text>
            <View style={[styles.inputWrapper, errors[field] && styles.inputError]}>
              <Ionicons name={icon as any} size={18} color="#90CAF9" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor="#90CAF9"
                keyboardType={keyboardType as any}
                autoCapitalize="none"
                secureTextEntry={secure}
                value={value}
                onChangeText={text => handleInputChange(field, text)}
                editable={!isLoading}
              />
            </View>
            {errors[field] && <Text style={styles.errorText}>{errors[field]}</Text>}
          </View>
        ))}

        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.disabledButton]}
          onPress={handleRegister}
          activeOpacity={0.85}
          disabled={isLoading}
        >
          <Text style={styles.primaryButtonText}>{isLoading ? 'Creating Account...' : 'Create Account'}</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.switchButton} onPress={() => setView('login')} activeOpacity={0.7}>
          <Text style={styles.switchButtonText}>
            Already have an account?{'  '}
            <Text style={styles.linkText}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {showSuccessNotification && (
        <View style={styles.notificationContainer}>
          <View style={styles.notification}>
            <Ionicons name="checkmark-circle" size={22} color="#1565C0" />
            <Text style={styles.notificationMessage}>{successMessage}</Text>
            <TouchableOpacity onPress={() => setShowSuccessNotification(false)} style={{ padding: 4 }}>
              <Ionicons name="close" size={18} color="#1565C0" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {view === 'landing' && renderLanding()}
        {view === 'login' && renderLogin()}
        {view === 'register' && renderRegister()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },

  // Landing
  content: {
    alignItems: 'center',
  },
  iconBackground: {
    width: 110,
    height: 110,
    borderRadius: 28,
    backgroundColor: '#1565C0',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 28,
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: '#0D47A1',
    letterSpacing: -1,
    marginBottom: 14,
  },
  dividerAccent: {
    width: 40,
    height: 3,
    backgroundColor: '#1565C0',
    borderRadius: 2,
    marginBottom: 48,
  },

  // Buttons
  buttonContainer: {
    width: '100%',
    gap: 14,
  },
  primaryButton: {
    backgroundColor: '#1565C0',
    borderRadius: 14,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#1565C0',
    borderRadius: 14,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#1565C0',
    fontSize: 16,
    fontWeight: '600',
  },

  // Form
  formContainer: {
    width: '100%',
  },
  backButton: {
    marginBottom: 28,
    alignSelf: 'flex-start',
    padding: 8,
    marginLeft: -8,
    backgroundColor: '#E3F2FD',
    borderRadius: 10,
  },
  formHeader: {
    marginBottom: 32,
  },
  formTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0D47A1',
    marginBottom: 6,
    letterSpacing: -1,
  },
  formSubtitle: {
    fontSize: 15,
    color: '#1976D2',
    fontWeight: '400',
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1565C0',
    marginBottom: 8,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#BBDEFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 4,
    fontWeight: '500',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0D47A1',
    fontWeight: '400',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: -6,
  },
  forgotPasswordText: {
    fontSize: 13,
    color: '#1565C0',
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#BBDEFB',
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 13,
    color: '#90CAF9',
    fontWeight: '500',
  },
  switchButton: {
    alignItems: 'center',
    padding: 10,
  },
  linkText: {
    color: '#1565C0',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  disabledButton: {
    opacity: 0.55,
  },

  // Notification
  notificationContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    padding: 16,
  },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    elevation: 4,
  },
  notificationMessage: {
    flex: 1,
    fontSize: 14,
    color: '#0D47A1',
    fontWeight: '600',
  },
});