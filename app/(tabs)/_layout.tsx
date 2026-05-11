import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const getDeviceType = () => {
  const aspectRatio = height / width;
  return {
    isSmallDevice: width < 375,
    isMediumDevice: width >= 375 && width < 414,
    isLargeDevice: width >= 414,
    hasNotch: aspectRatio > 2,
  };
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const device = getDeviceType();

  const getTabBarHeight = () => {
    if (Platform.OS === 'android') {
      return 60;
    }
    const baseHeight = device.isSmallDevice ? 50 : 55;
    return baseHeight + insets.bottom;
  };

  const getIconSize = () => {
    if (device.isSmallDevice) return 22;
    if (device.isMediumDevice) return 24;
    return 26;
  };

  const getFontSize = () => {
    if (device.isSmallDevice) return 10;
    if (device.isMediumDevice) return 11;
    return 12;
  };

  return (
    <Tabs
      initialRouteName="DashBoard"  // App loads directly to Dashboard
      screenOptions={{
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#999',
        headerShown: false,
        tabBarStyle: {
          height: getTabBarHeight(),
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 8,
          paddingTop: 8,
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#eee',
        },
        tabBarLabelStyle: {
          fontSize: getFontSize(),
          fontWeight: '600',
        },
      }}
    >
      {/* Dashboard Tab - First position */}
      <Tabs.Screen
        name="DashBoard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={getIconSize()}
              color={color}
            />
          ),
        }}
      />

      {/* Menu Tab - Second position */}
      <Tabs.Screen
        name="menu"
        options={{
          title: 'Menu',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'restaurant' : 'restaurant-outline'}
              size={getIconSize()}
              color={color}
            />
          ),
        }}
      />

      {/* Cart Tab - Third position */}
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'cart' : 'cart-outline'}
              size={getIconSize()}
              color={color}
            />
          ),
        }}
      />

      {/* Orders Tab - Fourth position */}
      <Tabs.Screen
        name="Order"
        options={{
          title: 'Orders',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'receipt' : 'receipt-outline'}
              size={getIconSize()}
              color={color}
            />
          ),
        }}
      />

      {/* Hide index tab */}
      <Tabs.Screen
        name="index"
        options={{
          href: null,
        }}
      />

      {/* Hide payments tab */}
      <Tabs.Screen
        name="payment"
        options={{
          href: null,
        }}
      />

      {/* Hide settings tab */}
      <Tabs.Screen
        name="settings"
        options={{
          href: null,
        }}
      />

      {/* Hide users tab */}
      <Tabs.Screen
        name="users"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}