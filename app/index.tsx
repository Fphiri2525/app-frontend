import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');

const API_URL = __DEV__
  ? `http://${Constants.expoConfig?.hostUri?.split(':')[0]}:3000`
  : 'https://your-production-api.com';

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
    setSuccessMessage(`Welcome back, ${userName}! Your order awaits. (${role})`);
    setShowSuccessNotification(true);
    setTimeout(() => {
      setShowSuccessNotification(false);
    }, 3000);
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
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        throw new Error(data.message || `Login failed with status: ${response.status}`);
      }

      if (data.success && data.data) {
        await AsyncStorage.setItem('userData', JSON.stringify(data.data));
        showLoginSuccess(data.data.fullname, data.data.role);
        setTimeout(() => {
          navigateBasedOnRole(data.data.role);
        }, 1000);
      } else {
        throw new Error(data.message || 'Login failed');
      }
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert(
          'Connection Failed',
          `Cannot connect to server.\n\n• Ensure backend is running on port 3000\n• Phone and PC must be on same WiFi\n• API: ${API_URL}`
        );
      } else {
        Alert.alert('Login Error', error instanceof Error ? error.message : 'Failed to login. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const navigateBasedOnRole = (role: string) => {
    const userRole = role.toLowerCase();
    switch (userRole) {
      case 'manager':
      case 'admin':
        router.replace('/(tabs)/DashBoard' as any);
        break;
      case 'customer':
        router.replace('/(customer)' as any);
        break;
      case 'delivery':
      case 'driver':
        router.replace('/(driver)' as any);
        break;
      case 'chef':
      case 'waiter':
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
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          fullname: fullName,
          email,
          password,
          role: 'Customer',
          contact_info: contactInfo,
        }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        throw new Error(data.message || `Server error: ${response.status}`);
      }

      Alert.alert('Account Created', 'Welcome to La Criso Eatery! Please sign in to start ordering.', [
        {
          text: 'Sign In',
          onPress: () => {
            setView('login');
            setFullName('');
            setEmail('');
            setPassword('');
            setConfirmPassword('');
            setContactInfo('');
            setErrors({});
          },
        },
      ]);
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Network request failed')) {
        Alert.alert(
          'Connection Failed',
          `Cannot connect to server.\n\n• Ensure backend is running on port 3000\n• Phone and PC must be on same WiFi\n• API: ${API_URL}`
        );
      } else {
        Alert.alert('Registration Error', error instanceof Error ? error.message : 'Failed to create account. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderLanding = () => (
    <View style={styles.content}>
      <View style={styles.heroSection}>
        <View style={styles.iconWrapper}>
          <View style={styles.iconBackground}>
            <Ionicons name="restaurant" size={56} color="#fff" />
          </View>
        </View>

        <Text style={styles.brandLabel}>Est. 2024 · Mzuzu, Malawi</Text>
        <Text style={styles.appName}>La Criso Eatery</Text>
        <View style={styles.dividerAccent} />
        <Text style={styles.appTagline}>
          Fresh meals from Mzuzu's{'\n'}favourite kitchen, delivered.
        </Text>
        <Text style={styles.appDescription}>
          Browse our curated menu, place orders in a few taps, and pay securely via mobile money — no queues, no hassle. Serving the Mzuzu community.
        </Text>
      </View>

      {/* Feature highlights */}
      <View style={styles.featuresGrid}>
        <View style={styles.featureCard}>
          <Ionicons name="phone-portrait-outline" size={22} color="#1565C0" />
          <Text style={styles.featureTitle}>Mobile Money</Text>
          <Text style={styles.featureDesc}>Pay via Airtel or TNM Money</Text>
        </View>
        <View style={styles.featureCard}>
          <Ionicons name="fast-food-outline" size={22} color="#1565C0" />
          <Text style={styles.featureTitle}>Live Menu</Text>
          <Text style={styles.featureDesc}>Always up-to-date dishes</Text>
        </View>
        <View style={styles.featureCard}>
          <Ionicons name="bicycle-outline" size={22} color="#1565C0" />
          <Text style={styles.featureTitle}>Fast Delivery</Text>
          <Text style={styles.featureDesc}>Track from kitchen to door</Text>
        </View>
        <View style={styles.featureCard}>
          <Ionicons name="headset-outline" size={22} color="#1565C0" />
          <Text style={styles.featureTitle}>Support</Text>
          <Text style={styles.featureDesc}>Real-time restaurant help</Text>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => setView('login')}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryButtonText}>Sign In</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" style={styles.buttonIcon} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => setView('register')}
          activeOpacity={0.85}
        >
          <Text style={styles.secondaryButtonText}>Create Account</Text>
        </TouchableOpacity>

        <Text style={styles.footerNote}>Serving the Mzuzu community · La Criso Eatery</Text>
      </View>
    </View>
  );

  const renderLogin = () => (
    <View style={styles.formContainer}>
      <TouchableOpacity style={styles.backButton} onPress={() => setView('landing')} activeOpacity={0.7}>
        <Ionicons name="arrow-back" size={22} color="#1565C0" />
      </TouchableOpacity>

      <View style={styles.formHeader}>
        <Text style={styles.formEyebrow}>Welcome Back</Text>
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
          <Text style={styles.primaryButtonText}>
            {isLoading ? 'Signing In...' : 'Sign In'}
          </Text>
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
        <Text style={styles.formEyebrow}>Get Started</Text>
        <Text style={styles.formTitle}>Create Account</Text>
        <Text style={styles.formSubtitle}>Join customers across Mzuzu</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Full Name</Text>
          <View style={[styles.inputWrapper, errors.fullName && styles.inputError]}>
            <Ionicons name="person-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="John Banda"
              placeholderTextColor="#90CAF9"
              value={fullName}
              onChangeText={text => handleInputChange('fullName', text)}
              editable={!isLoading}
            />
          </View>
          {errors.fullName && <Text style={styles.errorText}>{errors.fullName}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email Address</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
            <Ionicons name="mail-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#90CAF9"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={text => handleInputChange('email', text)}
              editable={!isLoading}
            />
          </View>
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Contact Number</Text>
          <View style={[styles.inputWrapper, errors.contactInfo && styles.inputError]}>
            <Ionicons name="call-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="+265 99 000 0000"
              placeholderTextColor="#90CAF9"
              keyboardType="phone-pad"
              value={contactInfo}
              onChangeText={text => handleInputChange('contactInfo', text)}
              editable={!isLoading}
            />
          </View>
          {errors.contactInfo && <Text style={styles.errorText}>{errors.contactInfo}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
            <Ionicons name="lock-closed-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Create a strong password"
              placeholderTextColor="#90CAF9"
              secureTextEntry
              value={password}
              onChangeText={text => handleInputChange('password', text)}
              editable={!isLoading}
            />
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Confirm Password</Text>
          <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
            <Ionicons name="lock-closed-outline" size={18} color="#90CAF9" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Confirm your password"
              placeholderTextColor="#90CAF9"
              secureTextEntry
              value={confirmPassword}
              onChangeText={text => handleInputChange('confirmPassword', text)}
              editable={!isLoading}
            />
          </View>
          {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
        </View>

        <View style={styles.termsContainer}>
          <Ionicons name="shield-checkmark-outline" size={15} color="#90CAF9" />
          <Text style={styles.termsText}>
            By creating an account, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, isLoading && styles.disabledButton]}
          onPress={handleRegister}
          activeOpacity={0.85}
          disabled={isLoading}
        >
          <Text style={styles.primaryButtonText}>
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </Text>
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
      <StatusBar barStyle="dark-content" backgroundColor="#F0F7FF" />

      {showSuccessNotification && (
        <View style={styles.notificationContainer}>
          <View style={styles.notification}>
            <Ionicons name="checkmark-circle" size={22} color="#1565C0" />
            <View style={styles.notificationContent}>
              <Text style={styles.notificationTitle}>Login Successful</Text>
              <Text style={styles.notificationMessage}>{successMessage}</Text>
            </View>
            <TouchableOpacity onPress={() => setShowSuccessNotification(false)} style={styles.notificationClose}>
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
    backgroundColor: '#F0F7FF',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  content: {
    alignItems: 'center',
  },

  // Hero Section
  heroSection: {
    alignItems: 'center',
    marginBottom: 24,
    width: '100%',
  },
  iconWrapper: {
    marginBottom: 28,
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
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  brandLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1565C0',
    letterSpacing: 3,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  appName: {
    fontSize: 38,
    fontWeight: '800',
    color: '#0D47A1',
    letterSpacing: -1.2,
    marginBottom: 14,
  },
  dividerAccent: {
    width: 48,
    height: 3,
    backgroundColor: '#90CAF9',
    borderRadius: 2,
    marginBottom: 20,
  },
  appTagline: {
    fontSize: 20,
    color: '#0D47A1',
    marginBottom: 14,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  appDescription: {
    fontSize: 15,
    color: '#1976D2',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
    fontWeight: '400',
    letterSpacing: 0.1,
  },

  // Feature Grid
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 28,
    width: '100%',
  },
  featureCard: {
    width: (width - 56 - 10) / 2,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBDEFB',
    padding: 14,
    alignItems: 'flex-start',
    gap: 6,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D47A1',
  },
  featureDesc: {
    fontSize: 12,
    color: '#1976D2',
    lineHeight: 17,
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
  buttonIcon: {
    marginLeft: 8,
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
    letterSpacing: 0.3,
  },
  footerNote: {
    fontSize: 12,
    color: '#90CAF9',
    textAlign: 'center',
    fontWeight: '500',
    letterSpacing: 0.2,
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
  formEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1565C0',
    letterSpacing: 4,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  formTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#0D47A1',
    marginBottom: 8,
    letterSpacing: -1,
  },
  formSubtitle: {
    fontSize: 15,
    color: '#1976D2',
    lineHeight: 22,
    fontWeight: '400',
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1565C0',
    marginBottom: 8,
    letterSpacing: 0.3,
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
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fff8f8',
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
    letterSpacing: 0.2,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: '#90CAF9',
    lineHeight: 18,
    fontWeight: '400',
  },

  // Divider
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 26,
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
  switchButtonText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '400',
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
    shadowColor: '#1565C0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  notificationContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0D47A1',
    marginBottom: 2,
    letterSpacing: 0.1,
  },
  notificationMessage: {
    fontSize: 13,
    color: '#1565C0',
    fontWeight: '400',
  },
  notificationClose: {
    padding: 4,
  },
});