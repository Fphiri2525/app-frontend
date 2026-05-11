import {
  FlatList,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  Switch,
  TextInput,
  Modal,
  Image,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Constants from 'expo-constants';

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: string;
  available: boolean;
  photo: string | null;
};

type NewItemType = {
  name: string;
  category: string;
  price: string;
  available: boolean;
  photo: string | null;
};

// Dynamic API URL — automatically picks up whatever IP expo is running on.
// No more hardcoding. This stays in sync with LandingScreen.
const API_URL = __DEV__
  ? `http://${Constants.expoConfig?.hostUri?.split(':')[0]}:3000`
  : 'https://your-production-api.com';

export default function MenuScreen() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newItem, setNewItem] = useState<NewItemType>({
    name: '',
    category: 'Breakfast',
    price: '',
    available: true,
    photo: null,
  });

  const categories = [
    { id: 'All', label: 'All', icon: 'grid-outline' },
    { id: 'Breakfast', label: 'Breakfast', icon: 'cafe-outline' },
    { id: 'Lunch', label: 'Lunch', icon: 'restaurant-outline' },
    { id: 'Supper', label: 'Supper', icon: 'moon-outline' },
  ];

  useEffect(() => {
    fetchMenuItems();
    requestMediaPermissions();
  }, []);

  const requestMediaPermissions = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant permission to access your photos');
      }
    } catch (err) {
      console.log('Permission error:', err);
    }
  };

  const fetchMenuItems = async () => {
    try {
      setIsFetching(true);
      setError(null);
      const response = await fetch(`${API_URL}/api/menu`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error('Invalid server response');
      }
      if (result.success && result.data) {
        const transformed = result.data.map((item: any) => ({
          id: item.id?.toString() || Date.now().toString(),
          name: item.name || item.foodname || '',
          category: item.category || 'Breakfast',
          price: `MWK ${item.price || 0}`,
          available: Boolean(item.available),
          photo: item.image || item.photo || null,
        }));
        setMenuItems(transformed);
      } else {
        setMenuItems([]);
        setError(result.message || 'No menu items found');
      }
    } catch (err) {
      console.log('Fetch error:', err);
      setMenuItems([]);
      setError('Failed to load menu. Please check your connection.');
    } finally {
      setIsFetching(false);
    }
  };

  const pickImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Required', 'Grant permission to access your photos');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        setNewItem((prev) => ({ ...prev, photo: result.assets[0].uri }));
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const addNewItem = async () => {
    if (!newItem.name?.trim()) {
      Alert.alert('Error', 'Please enter the food name');
      return;
    }
    if (!newItem.photo) {
      Alert.alert('Error', 'Please add a photo for the menu item');
      return;
    }
    if (!newItem.price?.trim()) {
      Alert.alert('Error', 'Please enter the price');
      return;
    }

    const priceNum = parseFloat(newItem.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();

      const uriParts = newItem.photo.split('.');
      const fileExtension = uriParts[uriParts.length - 1];
      const fileName = `${Date.now()}.${fileExtension}`;

      let mimeType = 'image/jpeg';
      if (fileExtension.toLowerCase() === 'png') mimeType = 'image/png';
      if (fileExtension.toLowerCase() === 'gif') mimeType = 'image/gif';
      if (fileExtension.toLowerCase() === 'webp') mimeType = 'image/webp';

      formData.append('image', {
        uri: newItem.photo,
        name: fileName,
        type: mimeType,
      } as any);

      formData.append('foodname', newItem.name.trim());
      formData.append('category', newItem.category);
      formData.append('price', priceNum.toString());
      formData.append('available', newItem.available ? '1' : '0');

      const response = await fetch(`${API_URL}/api/menu/add`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('Invalid server response');
      }

      if (!response.ok) throw new Error(data.message || 'Failed to add item');

      Alert.alert('Success', 'Menu item added successfully!');
      await fetchMenuItems();
      setNewItem({
        name: '',
        category: 'Breakfast',
        price: '',
        available: true,
        photo: null,
      });
      setShowAddModal(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add menu item');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems =
    selectedCategory === 'All'
      ? menuItems
      : menuItems.filter((item) => item.category === selectedCategory);

  const getCategoryCount = (cat: string) =>
    cat === 'All' ? menuItems.length : menuItems.filter((i) => i.category === cat).length;

  const renderMenuItem = ({ item }: { item: MenuItem }) => (
    <View style={styles.card}>
      <View style={styles.cardImageWrap}>
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.cardImage} />
        ) : (
          <View style={styles.cardImagePlaceholder}>
            <Ionicons name="fast-food-outline" size={28} color="#c4b5fd" />
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.cardName} numberOfLines={1}>
            {item.name}
          </Text>
          <View style={[styles.badge, item.available ? styles.badgeGreen : styles.badgeRed]}>
            <View style={[styles.badgeDot, item.available ? styles.dotGreen : styles.dotRed]} />
            <Text
              style={[
                styles.badgeText,
                item.available ? styles.badgeTextGreen : styles.badgeTextRed,
              ]}
            >
              {item.available ? 'Available' : 'Unavailable'}
            </Text>
          </View>
        </View>
        <Text style={styles.cardPrice}>{item.price}</Text>
        <View style={styles.cardFooter}>
          <View style={styles.categoryPill}>
            <Ionicons
              name={
                item.category === 'Breakfast'
                  ? 'cafe-outline'
                  : item.category === 'Lunch'
                  ? 'restaurant-outline'
                  : 'moon-outline'
              }
              size={12}
              color="#7c3aed"
            />
            <Text style={styles.categoryPillText}>{item.category}</Text>
          </View>
          <Switch
            value={item.available}
            onValueChange={() => {}}
            trackColor={{ false: '#e2e8f0', true: '#7c3aed' }}
            thumbColor="#ffffff"
            style={{ transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] }}
          />
        </View>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#f8f7ff' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <SafeAreaView style={styles.container} edges={['top']}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Menu</Text>
            <Text style={styles.headerSub}>{menuItems.length} items total</Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setShowAddModal(true)}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={20} color="#ffffff" />
            <Text style={styles.addBtnText}>Add Item</Text>
          </TouchableOpacity>
        </View>

        {/* CATEGORIES */}
        <View style={styles.catWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScroll}
          >
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, selectedCategory === cat.id && styles.catChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={15}
                  color={selectedCategory === cat.id ? '#ffffff' : '#7c3aed'}
                />
                <Text style={[styles.catText, selectedCategory === cat.id && styles.catTextActive]}>
                  {cat.label}
                </Text>
                <View
                  style={[styles.catCount, selectedCategory === cat.id && styles.catCountActive]}
                >
                  <Text
                    style={[
                      styles.catCountText,
                      selectedCategory === cat.id && styles.catCountTextActive,
                    ]}
                  >
                    {getCategoryCount(cat.id)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* CONTENT */}
        {isFetching ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.centerText}>Loading menu...</Text>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.center}>
            <View style={styles.emptyCircle}>
              <Ionicons name="restaurant-outline" size={48} color="#c4b5fd" />
            </View>
            <Text style={styles.emptyTitle}>{error || 'No items yet'}</Text>
            <Text style={styles.emptySubtitle}>
              {error ? 'Check your server connection' : 'Tap "Add Item" to get started'}
            </Text>
            {error && (
              <TouchableOpacity style={styles.retryBtn} onPress={fetchMenuItems}>
                <Ionicons name="refresh-outline" size={16} color="#7c3aed" />
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredItems}
            renderItem={renderMenuItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          />
        )}
      </SafeAreaView>

      {/* Modal for adding new item */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setShowAddModal(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>New Menu Item</Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* Photo */}
                <TouchableOpacity style={styles.photoPicker} onPress={pickImage} activeOpacity={0.8}>
                  {newItem.photo ? (
                    <>
                      <Image source={{ uri: newItem.photo }} style={styles.photoPreview} />
                      <View style={styles.photoOverlay}>
                        <Ionicons name="camera" size={20} color="#ffffff" />
                        <Text style={styles.photoOverlayText}>Change Photo</Text>
                      </View>
                    </>
                  ) : (
                    <View style={styles.photoEmpty}>
                      <View style={styles.photoIconCircle}>
                        <Ionicons name="camera-outline" size={28} color="#7c3aed" />
                      </View>
                      <Text style={styles.photoEmptyTitle}>Add Photo</Text>
                      <Text style={styles.photoEmptyHint}>Required • Tap to upload</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Food Name */}
                <View style={styles.field}>
                  <Text style={styles.label}>Food Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Grilled Chicken"
                    placeholderTextColor="#94a3b8"
                    value={newItem.name}
                    onChangeText={(t) => setNewItem((prev) => ({ ...prev, name: t }))}
                  />
                </View>

                {/* Category */}
                <View style={styles.field}>
                  <Text style={styles.label}>Category *</Text>
                  <View style={styles.catSelector}>
                    {['Breakfast', 'Lunch', 'Supper'].map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.catOption,
                          newItem.category === cat && styles.catOptionActive,
                        ]}
                        onPress={() => setNewItem((prev) => ({ ...prev, category: cat }))}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={
                            cat === 'Breakfast'
                              ? 'cafe-outline'
                              : cat === 'Lunch'
                              ? 'restaurant-outline'
                              : 'moon-outline'
                          }
                          size={15}
                          color={newItem.category === cat ? '#ffffff' : '#7c3aed'}
                        />
                        <Text
                          style={[
                            styles.catOptionText,
                            newItem.category === cat && styles.catOptionTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Price */}
                <View style={styles.field}>
                  <Text style={styles.label}>Price (MWK) *</Text>
                  <View style={styles.priceWrap}>
                    <Text style={styles.pricePre}>MWK</Text>
                    <TextInput
                      style={styles.priceInput}
                      placeholder="0"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      value={newItem.price}
                      onChangeText={(t) => setNewItem((prev) => ({ ...prev, price: t }))}
                    />
                  </View>
                </View>

                {/* Available */}
                <View style={styles.field}>
                  <View style={styles.toggleRow}>
                    <View>
                      <Text style={styles.label}>Available</Text>
                      <Text style={styles.toggleHint}>Show this item to customers</Text>
                    </View>
                    <Switch
                      value={newItem.available}
                      onValueChange={(val) => setNewItem((prev) => ({ ...prev, available: val }))}
                      trackColor={{ false: '#e2e8f0', true: '#7c3aed' }}
                      thumbColor="#ffffff"
                    />
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setShowAddModal(false)}
                  >
                    <Text style={styles.cancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveBtn, isLoading && { opacity: 0.7 }]}
                    onPress={addNewItem}
                    disabled={isLoading}
                    activeOpacity={0.85}
                  >
                    {isLoading ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />
                        <Text style={styles.saveText}>Save Item</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={{ height: 40 }} />
              </ScrollView>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f7ff' },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#ede9fe',
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#1e1b4b', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: '#7c3aed', marginTop: 2, fontWeight: '500' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7c3aed',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 6,
    elevation: 3,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },

  // Categories
  catWrap: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ede9fe',
  },
  catScroll: { paddingHorizontal: 16, gap: 10 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f3ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#ede9fe',
  },
  catChipActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  catText: { fontSize: 13, fontWeight: '600', color: '#7c3aed' },
  catTextActive: { color: '#ffffff' },
  catCount: {
    backgroundColor: '#ede9fe',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
    minWidth: 22,
    alignItems: 'center',
  },
  catCountActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  catCountText: { fontSize: 11, fontWeight: '700', color: '#7c3aed' },
  catCountTextActive: { color: '#ffffff' },

  // List
  list: { padding: 16 },

  // Card
  card: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cardImageWrap: { width: 90, height: 90 },
  cardImage: { width: '100%', height: '100%' },
  cardImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, padding: 12 },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardName: { fontSize: 15, fontWeight: '700', color: '#1e1b4b', flex: 1, marginRight: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    gap: 4,
  },
  badgeGreen: { backgroundColor: '#dcfce7' },
  badgeRed: { backgroundColor: '#fee2e2' },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  dotGreen: { backgroundColor: '#16a34a' },
  dotRed: { backgroundColor: '#dc2626' },
  badgeText: { fontSize: 11, fontWeight: '600' },
  badgeTextGreen: { color: '#16a34a' },
  badgeTextRed: { color: '#dc2626' },
  cardPrice: { fontSize: 14, fontWeight: '700', color: '#7c3aed', marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f3ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  categoryPillText: { fontSize: 11, color: '#7c3aed', fontWeight: '600' },

  // States
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  centerText: { marginTop: 12, fontSize: 14, color: '#7c3aed', fontWeight: '500' },
  emptyCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e1b4b',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: { fontSize: 13, color: '#94a3b8', textAlign: 'center', marginBottom: 20 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#7c3aed',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: { color: '#7c3aed', fontWeight: '600', fontSize: 14 },

  // Modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,10,40,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: 20,
    maxHeight: '92%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#1e1b4b' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Photo
  photoPicker: {
    width: '100%',
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#f5f3ff',
    borderWidth: 2,
    borderColor: '#ede9fe',
    borderStyle: 'dashed',
  },
  photoPreview: { width: '100%', height: '100%' },
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(124,58,237,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoOverlayText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  photoIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoEmptyTitle: { fontSize: 15, fontWeight: '700', color: '#1e1b4b' },
  photoEmptyHint: { fontSize: 12, color: '#7c3aed', fontWeight: '500' },

  // Form
  field: { marginBottom: 18 },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e1b4b',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#ede9fe',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e1b4b',
    backgroundColor: '#faf9ff',
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ede9fe',
    borderRadius: 12,
    backgroundColor: '#faf9ff',
    overflow: 'hidden',
  },
  pricePre: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#7c3aed',
    backgroundColor: '#f5f3ff',
    borderRightWidth: 1,
    borderRightColor: '#ede9fe',
  },
  priceInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e1b4b',
  },
  catSelector: { flexDirection: 'row', gap: 8 },
  catOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#f5f3ff',
    borderWidth: 1.5,
    borderColor: '#ede9fe',
  },
  catOptionActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  catOptionText: { fontSize: 13, fontWeight: '600', color: '#7c3aed' },
  catOptionTextActive: { color: '#ffffff' },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f5f3ff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#ede9fe',
  },
  toggleHint: { fontSize: 12, color: '#94a3b8', marginTop: 2 },

  // Actions
  actions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#64748b' },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 3,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  saveText: { fontSize: 15, fontWeight: '700', color: '#ffffff' },
});