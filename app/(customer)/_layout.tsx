import { useState, useRef, createContext, useContext, useEffect } from 'react';
import { Stack, useRouter, usePathname } from 'expo-router';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  Pressable,
  Modal,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.72;

const NAV_ITEMS = [
  { name: 'index',  label: 'Home',   icon: 'home-outline',       iconActive: 'home'        },
  { name: 'menu',   label: 'Menu',   icon: 'restaurant-outline',  iconActive: 'restaurant'  },
  { name: 'cart',   label: 'Cart',   icon: 'cart-outline',        iconActive: 'cart'        },
  { name: 'orders', label: 'Orders', icon: 'receipt-outline',     iconActive: 'receipt'     },
];

interface CustomerLayoutContextType {
  openSidebar: () => void;
  openProfile: () => void;
}

const CustomerLayoutContext = createContext<CustomerLayoutContextType | undefined>(undefined);

export const useCustomerLayout = () => {
  const context = useContext(CustomerLayoutContext);
  if (!context) {
    throw new Error('useCustomerLayout must be used within a CustomerLayoutProvider');
  }
  return context;
};

// ─── Shared TopBar ─────────────────────────────────────────────────────────
interface TopBarProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export function TopBar({ title, showBack = false, onBack }: TopBarProps) {
  const { openSidebar, openProfile } = useCustomerLayout();
  const insets = useSafeAreaInsets();

  return (
    <View style={[topBarStyles.wrapper, { paddingTop: insets.top }]}>
      <View style={topBarStyles.inner}>
        {/* Left: hamburger or back */}
        <TouchableOpacity
          style={topBarStyles.iconBtn}
          onPress={showBack ? onBack : openSidebar}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons
            name={showBack ? 'arrow-back' : 'menu-outline'}
            size={22}
            color="#111827"
          />
        </TouchableOpacity>

        {/* Center: brand or title */}
        <View style={topBarStyles.center}>
          {title ? (
            <Text style={topBarStyles.pageTitle}>{title}</Text>
          ) : (
            <View style={topBarStyles.brandRow}>
              <View style={topBarStyles.brandDot} />
              <Text style={topBarStyles.brandName}>FOODIE DASH</Text>
            </View>
          )}
        </View>

        {/* Right: profile avatar */}
        <TouchableOpacity style={topBarStyles.avatarBtn} onPress={openProfile}>
          <View style={topBarStyles.avatar}>
            <Ionicons name="person" size={15} color="#fff" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const topBarStyles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 100,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  brandName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 2,
  },
  pageTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: -0.3,
  },
  avatarBtn: {
    padding: 2,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#DBEAFE',
  },
});

// ─── Root Layout ────────────────────────────────────────────────────────────
export default function CustomerLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileCardVisible, setProfileCardVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const currentRoute = pathname.split('/').pop() ?? 'index';

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userData = await AsyncStorage.getItem('userData');
        if (!userData) {
          // No user data, redirect to login
          router.replace('/login');
        }
      } catch (error) {
        console.error('Auth check error:', error);
        router.replace('/login');
      }
    };
    checkAuth();
  }, []);

  const openSidebar = () => {
    setSidebarOpen(true);
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeSidebar = () => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: -SIDEBAR_WIDTH,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setSidebarOpen(false));
  };

  const navigate = (name: string) => {
    closeSidebar();
    if (name === 'index') {
      router.push('/(customer)/');
    } else {
      router.push(`/(customer)/${name}` as any);
    }
  };

  const handleLogout = async () => {
    try {
      // Close all modals and sidebars
      setProfileCardVisible(false);
      closeSidebar();
      
      // Clear user data from storage
      await AsyncStorage.removeItem('userData');
      await AsyncStorage.removeItem('userToken'); // Clear any other stored data
      
      // Navigate to login screen with reset
      // Using replace to prevent going back to customer area
      router.replace('/index');
      
      // Optional: Show logout confirmation
      // Alert.alert('Logged Out', 'You have been successfully logged out.');
      
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  return (
    <CustomerLayoutContext.Provider value={{ openSidebar, openProfile: () => setProfileCardVisible(true) }}>
      <View style={styles.root}>

        {/* ── Profile Popup Card ── */}
        <Modal
          visible={profileCardVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setProfileCardVisible(false)}
        >
          <Pressable style={styles.profileOverlay} onPress={() => setProfileCardVisible(false)}>
            <View style={[styles.profileCard, { top: insets.top + 58 }]}>
              <View style={styles.profileCardHeader}>
                <View style={styles.profileCardAvatar}>
                  <Ionicons name="person" size={22} color="#fff" />
                </View>
                <View>
                  <Text style={styles.profileCardName}>My Account</Text>
                  <Text style={styles.profileCardRole}>Customer</Text>
                </View>
              </View>

              <View style={styles.profileCardDivider} />

              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
                <View style={styles.logoutIconBox}>
                  <Ionicons name="log-out-outline" size={16} color="#EF4444" />
                </View>
                <Text style={styles.logoutText}>Log Out</Text>
                <Ionicons name="chevron-forward" size={14} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>

        {/* ── Screen Content ── */}
        <View style={styles.content}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
          />
        </View>

        {/* ── Overlay ── */}
        {sidebarOpen && (
          <Animated.View style={[styles.overlay, { opacity: overlayAnim }]} pointerEvents="auto">
            <Pressable style={StyleSheet.absoluteFill} onPress={closeSidebar} />
          </Animated.View>
        )}

        {/* ── Sidebar ── */}
        <Animated.View
          style={[
            styles.sidebar,
            {
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 16,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {/* Sidebar Header */}
          <View style={styles.sidebarHeader}>
            <View style={styles.sidebarBrand}>
              <View style={styles.sidebarBrandDot} />
              <View>
                <Text style={styles.sidebarBrandName}>FOODIE DASH</Text>
                <Text style={styles.sidebarBrandSub}>Fresh • Fast • Delicious</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={closeSidebar}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={18} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.sidebarDivider} />

          {/* Nav Items */}
          <View style={styles.navList}>
            {NAV_ITEMS.map((item) => {
              const isActive = currentRoute === item.name;
              return (
                <TouchableOpacity
                  key={item.name}
                  style={[styles.navItem, isActive && styles.navItemActive]}
                  onPress={() => navigate(item.name)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.navIconWrap, isActive && styles.navIconWrapActive]}>
                    <Ionicons
                      name={(isActive ? item.iconActive : item.icon) as any}
                      size={19}
                      color={isActive ? '#2563EB' : '#9CA3AF'}
                    />
                  </View>
                  <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                  {isActive && <View style={styles.activeBar} />}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sidebarDivider} />

          {/* Footer */}
          <View style={styles.sidebarFooter}>
            <TouchableOpacity style={styles.navItem} onPress={handleLogout} activeOpacity={0.7}>
              <View style={[styles.navIconWrap, styles.logoutIconWrap]}>
                <Ionicons name="log-out-outline" size={19} color="#EF4444" />
              </View>
              <Text style={[styles.navLabel, { color: '#EF4444' }]}>Log Out</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </CustomerLayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Profile Card
  profileOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  profileCard: {
    position: 'absolute',
    right: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    width: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    overflow: 'hidden',
  },
  profileCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
    backgroundColor: '#F9FAFB',
  },
  profileCardAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCardName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  profileCardRole: {
    fontSize: 11,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },
  profileCardDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 10,
  },
  logoutIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },

  // Content
  content: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Overlay
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 20,
  },

  // Sidebar
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#FFFFFF',
    zIndex: 30,
    borderRightWidth: 1,
    borderRightColor: '#F3F4F6',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 0 },
        shadowOpacity: 0.1,
        shadowRadius: 14,
      },
      android: { elevation: 16 },
    }),
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sidebarBrandDot: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  sidebarBrandName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: 1.5,
  },
  sidebarBrandSub: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 18,
    marginVertical: 6,
  },
  navList: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 12,
  },
  navItemActive: {
    backgroundColor: '#EFF6FF',
  },
  navIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconWrapActive: {
    backgroundColor: '#DBEAFE',
  },
  logoutIconWrap: {
    backgroundColor: '#FEF2F2',
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  navLabelActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  activeBar: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#2563EB',
  },
  sidebarFooter: {
    paddingHorizontal: 10,
    paddingTop: 6,
  },
});