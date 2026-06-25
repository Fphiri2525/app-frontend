// app/chelf/_layout.tsx
import { useState } from 'react';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Platform,
  Dimensions,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Pressable,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const LIGHT_THEME = {
  background: '#ffffff',
  topBar: '#ffffff',
  text: '#111111',
  subText: '#666666',
  accent: '#111111',
  border: '#eeeeee',
  shadow: 'rgba(0,0,0,0.08)',
};

const DARK_THEME = {
  background: '#111111',
  topBar: '#1c1c1e',
  text: '#ffffff',
  subText: '#aaaaaa',
  accent: '#ffffff',
  border: '#2c2c2e',
  shadow: 'rgba(0,0,0,0.4)',
};

const NAV_ITEMS = [
  { name: 'DashBoard', label: 'Dashboard', icon: 'home', iconOutline: 'home-outline' },
  { name: 'menu', label: 'Menu', icon: 'restaurant', iconOutline: 'restaurant-outline' },
  { name: 'payment', label: 'Payment', icon: 'card', iconOutline: 'card-outline' },
  { name: 'Order', label: 'Orders', icon: 'receipt', iconOutline: 'receipt-outline' },
  { name: 'users', label: 'Users', icon: 'people', iconOutline: 'people-outline' },
  { name: 'settings', label: 'Settings', icon: 'settings', iconOutline: 'settings-outline' },
];

export default function RootLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  const topBarHeight = (Platform.OS === 'ios' ? insets.top : StatusBar.currentHeight ?? 24) + 52;

  const getCurrentRouteName = () => {
    if (!pathname) return 'DashBoard';
    const parts = pathname.split('/');
    return parts[parts.length - 1] || 'DashBoard';
  };

  const currentRoute = getCurrentRouteName();

  const handleLogout = () => {
    setDropdownOpen(false);
    // Optional: clear auth token/session here before navigating, e.g.
    // await AsyncStorage.removeItem('userToken');

    // Navigates to my-app/app/index.tsx
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.topBar}
      />

      {/* TOP BAR */}
      <View
        style={[
          styles.topBar,
          {
            height: topBarHeight,
            paddingTop: Platform.OS === 'ios' ? insets.top : StatusBar.currentHeight ?? 24,
            backgroundColor: theme.topBar,
            borderBottomColor: theme.border,
            shadowColor: theme.shadow,
          },
        ]}
      >
        <View style={styles.leftPlaceholder} />

        <Text style={[styles.topBarTitle, { color: theme.text }]}>
          {NAV_ITEMS.find((i) => i.name === currentRoute)?.label ?? 'Dashboard'}
        </Text>

        <TouchableOpacity
          style={styles.dotsBtn}
          onPress={() => setDropdownOpen(true)}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="ellipsis-vertical" size={20} color={theme.text} />
        </TouchableOpacity>
      </View>

      {/* THREE-DOTS DROPDOWN */}
      <Modal
        visible={dropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDropdownOpen(false)}
      >
        <Pressable style={styles.dropdownOverlay} onPress={() => setDropdownOpen(false)}>
          <View
            style={[
              styles.dropdownMenu,
              {
                backgroundColor: theme.background,
                borderColor: theme.border,
                top: topBarHeight + 4,
              },
            ]}
          >
            {/* Theme Toggle */}
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setIsDark(!isDark);
                setDropdownOpen(false);
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: theme.border }]}>
                <Ionicons name={isDark ? 'moon' : 'sunny'} size={17} color={theme.text} />
              </View>
              <Text style={[styles.dropdownItemText, { color: theme.text }]}>
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </Text>
            </TouchableOpacity>

            <View style={[styles.dropdownDivider, { backgroundColor: theme.border }]} />

            {/* Settings */}
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setDropdownOpen(false);
                router.push('/settings');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: theme.border }]}>
                <Ionicons name="settings-outline" size={17} color={theme.text} />
              </View>
              <Text style={[styles.dropdownItemText, { color: theme.text }]}>Settings</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.subText} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            {/* Users */}
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => {
                setDropdownOpen(false);
                router.push('/users');
              }}
              activeOpacity={0.7}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: theme.border }]}>
                <Ionicons name="people-outline" size={17} color={theme.text} />
              </View>
              <Text style={[styles.dropdownItemText, { color: theme.text }]}>Users</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.subText} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>

            <View style={[styles.dropdownDivider, { backgroundColor: theme.border }]} />

            {/* Logout */}
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: theme.border }]}>
                <Ionicons name="log-out-outline" size={17} color={theme.text} />
              </View>
              <Text style={[styles.dropdownItemText, { color: theme.text }]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* MAIN CONTENT - TABS */}
      <View style={{ flex: 1 }}>
        <Tabs
          initialRouteName="DashBoard"
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: 'none' },
          }}
        >
          <Tabs.Screen name="DashBoard" />
          <Tabs.Screen name="menu" />
          <Tabs.Screen name="payment" />
          <Tabs.Screen name="Order" />
          <Tabs.Screen name="users" />
          <Tabs.Screen name="settings" />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 10,
  },
  leftPlaceholder: {
    width: 40,
  },
  dotsBtn: {
    width: 40,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  dropdownMenu: {
    position: 'absolute',
    right: 14,
    borderRadius: 14,
    minWidth: 200,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 12,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  dropdownIconWrap: {
    width: 32, 
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownItemText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  dropdownDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});