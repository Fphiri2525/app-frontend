import React, { useState, useEffect } from 'react';
import { 
  Text, 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCustomerLayout } from './_layout';

const { width } = Dimensions.get('window');

type MenuItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: string;
  available: boolean;
  photo: string | null;
  image?: string | null;
};

type OrderItem = {
  id: string;
  name: string;
  price: string;
  quantity: number;
  photo: string | null;
};

export default function CustomerMenu() {
  const router = useRouter();
  const { openSidebar } = useCustomerLayout();
  const insets = useSafeAreaInsets();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const categories = ['All', 'Breakfast', 'Lunch', 'Supper'];
  const API_URL = 'http://192.168.142.144:3000';

  useEffect(() => {
    fetchMenuItems();
  }, []);

  const fetchMenuItems = async () => {
    try {
      setIsFetching(true);
      setError(null);

      const response = await fetch(`${API_URL}/api/menu`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      const result = await response.json();
      console.log('📥 Raw API response sample:', result.data?.[0]);

      if (result.success && result.data && result.data.length > 0) {
        const transformedData = result.data.map((item: any) => {
          let imagePath = item.image || item.photo || null;
          const isLocalFile = imagePath && imagePath.startsWith('file://');
          let displayImage = null;
          
          if (!isLocalFile && imagePath) {
            if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
              displayImage = imagePath;
            } 
            else if (imagePath.startsWith('/')) {
              displayImage = `${API_URL}${imagePath}`;
            }
            else if (imagePath && !imagePath.includes('file://')) {
              displayImage = `${API_URL}/uploads/${encodeURIComponent(imagePath)}`;
            }
          }
          
          console.log(`📸 Item: ${item.name}, Image path: ${imagePath}, Display: ${displayImage}`);
          
          return {
            id: item.id?.toString(),
            name: item.name || item.foodname || 'Unnamed Item',
            description: item.description || 'Freshly prepared with quality ingredients',
            category: item.category || 'Lunch',
            price: `MWK ${parseFloat(item.price || 0).toLocaleString()}`,
            available: Boolean(item.available),
            photo: displayImage,
            image: item.image,
          };
        });

        const availableItems = transformedData.filter((item: MenuItem) => item.available);
        setMenuItems(availableItems);
        console.log(`✅ Loaded ${availableItems.length} available items`);
      } else {
        setMenuItems([]);
        setError('No menu items available right now.');
      }
    } catch (error) {
      console.error('❌ Error fetching menu:', error);
      setMenuItems([]);
      setError('Could not load menu. Please check your connection.');
    } finally {
      setIsFetching(false);
    }
  };

  const handleImageError = (itemId: string, itemName: string) => {
    console.log(`❌ Image failed to load for: ${itemName}`);
    setImageErrors(prev => ({ ...prev, [itemId]: true }));
  };

  const filteredItems = selectedCategory === 'All'
    ? menuItems
    : menuItems.filter(item => item.category === selectedCategory);

  const addToCart = (item: MenuItem) => {
    setOrderItems(prev => {
      const existing = prev.find(o => o.id === item.id);
      if (existing) {
        return prev.map(o =>
          o.id === item.id ? { ...o, quantity: o.quantity + 1 } : o
        );
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, quantity: 1, photo: item.photo }];
    });
    Alert.alert('Added!', `${item.name} added to cart`, [{ text: 'OK' }]);
  };

  const updateQuantity = (id: string, change: number) => {
    setOrderItems(prev =>
      prev
        .map(item => item.id === id ? { ...item, quantity: item.quantity + change } : item)
        .filter(item => item.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    Alert.alert('Remove Item', 'Remove this item from your cart?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => setOrderItems(prev => prev.filter(i => i.id !== id)) },
    ]);
  };

  const parsePrice = (price: string) =>
    parseFloat(price.replace('MWK ', '').replace(/,/g, ''));

  const calculateTotal = () =>
    orderItems.reduce((total, item) => total + parsePrice(item.price) * item.quantity, 0);

  const getTotalItems = () =>
    orderItems.reduce((count, item) => count + item.quantity, 0);

  const renderMenuItem = (item: MenuItem) => {
    const hasImageError = imageErrors[item.id];
    const hasValidImage = item.photo && !hasImageError;
    
    return (
      <View style={styles.menuItem} key={item.id}>
        {hasValidImage ? (
          <Image 
            source={{ uri: item.photo }} 
            style={styles.itemPhoto}
            onError={() => handleImageError(item.id, item.name)}
          />
        ) : (
          <View style={[styles.itemPhoto, styles.itemPhotoPlaceholder]}>
            <Ionicons name="fast-food-outline" size={36} color="#9CA3AF" />
          </View>
        )}
        <View style={styles.itemDetails}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemDescription} numberOfLines={2}>{item.description}</Text>
          <View style={styles.itemFooter}>
            <Text style={styles.itemPrice}>{item.price}</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
              <Ionicons name="add-circle" size={30} color="#2563EB" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderOrderItem = (item: OrderItem) => (
    <View style={styles.orderItem} key={item.id}>
      <View style={styles.orderItemInfo}>
        <Text style={styles.orderItemName}>{item.name}</Text>
        <Text style={styles.orderItemPrice}>{item.price}</Text>
      </View>
      <View style={styles.orderItemControls}>
        <TouchableOpacity style={styles.quantityButton} onPress={() => updateQuantity(item.id, -1)}>
          <Ionicons name="remove" size={16} color="#2563EB" />
        </TouchableOpacity>
        <Text style={styles.quantityText}>{item.quantity}</Text>
        <TouchableOpacity style={styles.quantityButton} onPress={() => updateQuantity(item.id, 1)}>
          <Ionicons name="add" size={16} color="#2563EB" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.removeButton} onPress={() => removeItem(item.id)}>
          <Ionicons name="trash-outline" size={18} color="#DC2626" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={openSidebar} style={styles.menuButton}>
              <Ionicons name="menu-outline" size={24} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.title}>Our Menu</Text>
          </View>
          <TouchableOpacity onPress={() => setOrderModalVisible(true)} style={styles.cartButton}>
            <Ionicons name="cart-outline" size={24} color="#111827" />
            {getTotalItems() > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{getTotalItems()}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Category Filter */}
        <View style={styles.categoriesContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[styles.categoryButton, selectedCategory === category && styles.categoryButtonActive]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Menu Items */}
        {isFetching ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.centerText}>Loading menu...</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Ionicons name="restaurant-outline" size={56} color="#D1D5DB" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchMenuItems}>
              <Ionicons name="refresh-outline" size={16} color="#2563EB" />
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="search-outline" size={56} color="#D1D5DB" />
            <Text style={styles.errorText}>No items in this category</Text>
          </View>
        ) : (
          <ScrollView style={styles.menuList} showsVerticalScrollIndicator={false}>
            <View style={styles.menuGrid}>
              {filteredItems.map(renderMenuItem)}
            </View>
            {/* Add bottom padding to account for floating button */}
            <View style={{ height: orderItems.length > 0 ? 100 : 20 }} />
          </ScrollView>
        )}

        {/* Cart Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={orderModalVisible}
          onRequestClose={() => setOrderModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalContainer}
            activeOpacity={1}
            onPress={() => setOrderModalVisible(false)}
          >
            <TouchableOpacity activeOpacity={1} onPress={() => {}}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Your Cart</Text>
                  <TouchableOpacity onPress={() => setOrderModalVisible(false)}>
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                {orderItems.length === 0 ? (
                  <View style={styles.emptyOrder}>
                    <Ionicons name="cart-outline" size={64} color="#D1D5DB" />
                    <Text style={styles.emptyOrderText}>Your cart is empty</Text>
                    <Text style={styles.emptyOrderSubtext}>Add items from the menu</Text>
                  </View>
                ) : (
                  <>
                    <ScrollView style={styles.orderList}>
                      {orderItems.map(renderOrderItem)}
                    </ScrollView>
                    <View style={styles.orderSummary}>
                      <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Subtotal:</Text>
                        <Text style={styles.totalAmount}>MWK {calculateTotal().toLocaleString()}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.checkoutButton}
                        onPress={() => {
                          setOrderModalVisible(false);
                          router.push({
                            pathname: './cart',
                            params: { cartItems: JSON.stringify(orderItems) },
                          });
                        }}
                      >
                        <Text style={styles.checkoutButtonText}>Proceed to Cart →</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>

      {/* Floating Cart Button - MOVED OUTSIDE SafeAreaView */}
      {orderItems.length > 0 && (
        <TouchableOpacity 
          style={[
            styles.floatingButton, 
            { bottom: insets.bottom > 0 ? insets.bottom + 20 : 20 }
          ]} 
          onPress={() => setOrderModalVisible(true)}
        >
          <View style={styles.floatingButtonContent}>
            <Ionicons name="cart" size={22} color="#fff" />
            <Text style={styles.floatingButtonText}>View Cart ({getTotalItems()})</Text>
            <Text style={styles.floatingButtonPrice}>MWK {calculateTotal().toLocaleString()}</Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#FFFFFF'
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    paddingVertical: 16, 
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, 
    borderBottomColor: '#F3F4F6'
  },
  menuButton: {
    padding: 8,
  },
  cartButton: {
    padding: 8,
    position: 'relative',
  },
  title: { 
    fontSize: 22, 
    fontWeight: '700', 
    color: '#111827' 
  },
  badge: { 
    position: 'absolute', 
    top: 0, 
    right: 0, 
    backgroundColor: '#EF4444', 
    borderRadius: 10, 
    width: 18, 
    height: 18, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  badgeText: { 
    color: '#FFFFFF', 
    fontSize: 10, 
    fontWeight: 'bold' 
  },
  categoriesContainer: { 
    backgroundColor: '#FFFFFF',
    paddingVertical: 12, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F3F4F6' 
  },
  categoryButton: { 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    marginHorizontal: 6, 
    borderRadius: 25, 
    backgroundColor: '#F9FAFB' 
  },
  categoryButtonActive: { 
    backgroundColor: '#2563EB' 
  },
  categoryText: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#6B7280' 
  },
  categoryTextActive: { 
    color: '#FFFFFF' 
  },
  menuList: { 
    flex: 1 
  },
  menuGrid: { 
    padding: 12, 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between' 
  },
  menuItem: { 
    width: (width - 36) / 2, 
    backgroundColor: '#FFFFFF', 
    borderRadius: 16, 
    marginBottom: 16, 
    overflow: 'hidden', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 8, 
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  itemPhoto: { 
    width: '100%', 
    height: 140,
    backgroundColor: '#F9FAFB'
  },
  itemPhotoPlaceholder: { 
    backgroundColor: '#F9FAFB', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  itemDetails: { 
    padding: 12 
  },
  itemName: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#111827', 
    marginBottom: 4 
  },
  itemDescription: { 
    fontSize: 12, 
    color: '#6B7280', 
    marginBottom: 8, 
    lineHeight: 16 
  },
  itemFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  itemPrice: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#2563EB' 
  },
  addButton: { 
    padding: 2 
  },
  center: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 40 
  },
  centerText: { 
    marginTop: 12, 
    fontSize: 14, 
    color: '#6B7280' 
  },
  errorText: { 
    fontSize: 16, 
    fontWeight: '600', 
    color: '#6B7280', 
    marginTop: 16, 
    textAlign: 'center' 
  },
  retryBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    marginTop: 16, 
    borderWidth: 1.5, 
    borderColor: '#2563EB', 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    borderRadius: 10 
  },
  retryText: { 
    color: '#2563EB', 
    fontWeight: '600' 
  },
  floatingButton: { 
    position: 'absolute', 
    left: 20, 
    right: 20, 
    backgroundColor: '#2563EB', 
    borderRadius: 14, 
    paddingVertical: 14, 
    elevation: 6, 
    shadowColor: '#2563EB', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.3, 
    shadowRadius: 8,
    zIndex: 999,
  },
  floatingButtonContent: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 10 
  },
  floatingButtonText: { 
    color: '#FFFFFF', 
    fontSize: 15, 
    fontWeight: '600' 
  },
  floatingButtonPrice: { 
    color: '#FFFFFF', 
    fontSize: 15, 
    fontWeight: '700' 
  },
  modalContainer: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.5)', 
    justifyContent: 'flex-end' 
  },
  modalContent: { 
    backgroundColor: '#FFFFFF', 
    borderTopLeftRadius: 20, 
    borderTopRightRadius: 20, 
    maxHeight: '80%' 
  },
  modalHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 20, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F3F4F6' 
  },
  modalTitle: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#111827' 
  },
  orderList: { 
    maxHeight: 400, 
    paddingHorizontal: 20 
  },
  orderItem: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingVertical: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F3F4F6' 
  },
  orderItemInfo: { 
    flex: 1 
  },
  orderItemName: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#111827', 
    marginBottom: 4 
  },
  orderItemPrice: { 
    fontSize: 13, 
    color: '#2563EB', 
    fontWeight: '600' 
  },
  orderItemControls: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 10 
  },
  quantityButton: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    backgroundColor: '#EFF6FF', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  quantityText: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#111827', 
    minWidth: 20, 
    textAlign: 'center' 
  },
  removeButton: { 
    padding: 6, 
    marginLeft: 4 
  },
  orderSummary: { 
    padding: 20, 
    borderTopWidth: 1, 
    borderTopColor: '#F3F4F6' 
  },
  totalRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 16 
  },
  totalLabel: { 
    fontSize: 16, 
    color: '#6B7280' 
  },
  totalAmount: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: '#111827' 
  },
  checkoutButton: { 
    backgroundColor: '#2563EB', 
    borderRadius: 12, 
    paddingVertical: 16, 
    alignItems: 'center' 
  },
  checkoutButtonText: { 
    color: '#FFFFFF', 
    fontSize: 16, 
    fontWeight: '600' 
  },
  emptyOrder: { 
    padding: 40, 
    alignItems: 'center' 
  },
  emptyOrderText: { 
    fontSize: 18, 
    fontWeight: '600', 
    color: '#6B7280', 
    marginTop: 16 
  },
  emptyOrderSubtext: { 
    fontSize: 14, 
    color: '#9CA3AF', 
    marginTop: 4 
  },
});