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
  Animated,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useRef } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../../constants/api';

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

type ModalMode = 'add' | 'edit';

export default function MenuScreen() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>('add');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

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

  const openAddModal = () => {
    setModalMode('add');
    setEditingItem(null);
    setNewItem({ name: '', category: 'Breakfast', price: '', available: true, photo: null });
    setShowAddModal(true);
  };

  const openEditModal = (item: MenuItem) => {
    setModalMode('edit');
    setEditingItem(item);
    const rawPrice = item.price.replace('MWK ', '').trim();
    setNewItem({
      name: item.name,
      category: item.category,
      price: rawPrice,
      available: item.available,
      photo: item.photo,
    });
    setOpenMenuId(null);
    setShowAddModal(true);
  };

  const handleDelete = (item: MenuItem) => {
    setOpenMenuId(null);
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_URL}/api/menu/${item.id}`, {
                method: 'DELETE',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
              });
              if (!response.ok) throw new Error('Failed to delete');
              await fetchMenuItems();
              Alert.alert('Deleted', `"${item.name}" has been removed.`);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete item');
            }
          },
        },
      ]
    );
  };

  const addNewItem = async () => {
    if (!newItem.name?.trim()) { Alert.alert('Error', 'Please enter the food name'); return; }
    if (!newItem.photo) { Alert.alert('Error', 'Please add a photo for the menu item'); return; }
    if (!newItem.price?.trim()) { Alert.alert('Error', 'Please enter the price'); return; }
    const priceNum = parseFloat(newItem.price);
    if (isNaN(priceNum) || priceNum <= 0) { Alert.alert('Error', 'Please enter a valid price'); return; }

    setIsLoading(true);
    try {
      const formData = new FormData();
      const isLocalUri = newItem.photo.startsWith('file://') || newItem.photo.startsWith('content://');

      if (isLocalUri) {
        const uriParts = newItem.photo.split('.');
        const fileExtension = uriParts[uriParts.length - 1];
        const fileName = `${Date.now()}.${fileExtension}`;
        let mimeType = 'image/jpeg';
        if (fileExtension.toLowerCase() === 'png') mimeType = 'image/png';
        if (fileExtension.toLowerCase() === 'gif') mimeType = 'image/gif';
        if (fileExtension.toLowerCase() === 'webp') mimeType = 'image/webp';
        formData.append('image', { uri: newItem.photo, name: fileName, type: mimeType } as any);
      }

      formData.append('foodname', newItem.name.trim());
      formData.append('category', newItem.category);
      formData.append('price', priceNum.toString());
      formData.append('available', newItem.available ? '1' : '0');

      const isEdit = modalMode === 'edit' && editingItem;
      const url = isEdit ? `${API_URL}/api/menu/${editingItem.id}` : `${API_URL}/api/menu/add`;
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, { method, body: formData, headers: { 'Content-Type': 'multipart/form-data' } });
      const text = await response.text();
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('Invalid server response'); }
      if (!response.ok) throw new Error(data.message || 'Failed to save item');

      Alert.alert('Success', isEdit ? 'Menu item updated!' : 'Menu item added!');
      await fetchMenuItems();
      setShowAddModal(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save menu item');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredItems =
    selectedCategory === 'All' ? menuItems : menuItems.filter((item) => item.category === selectedCategory);

  const getCategoryCount = (cat: string) =>
    cat === 'All' ? menuItems.length : menuItems.filter((i) => i.category === cat).length;

  const getCategoryColor = (cat: string) => {
    if (cat === 'Breakfast') return { bg: '#FFF7ED', text: '#C2410C', dot: '#FB923C' };
    if (cat === 'Lunch') return { bg: '#F0FDF4', text: '#15803D', dot: '#4ADE80' };
    return { bg: '#EEF2FF', text: '#4338CA', dot: '#818CF8' };
  };

  const renderMenuItem = ({ item }: { item: MenuItem }) => {
    const catColor = getCategoryColor(item.category);
    const isMenuOpen = openMenuId === item.id;

    return (
      <View style={styles.card}>
        {/* Image */}
        <View style={styles.cardImageWrap}>
          {item.photo ? (
            <Image source={{ uri: item.photo }} style={styles.cardImage} />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="fast-food-outline" size={30} color="#D1D5DB" />
            </View>
          )}
          {/* Availability dot */}
          <View style={[styles.availDot, item.available ? styles.availDotGreen : styles.availDotRed]} />
        </View>

        {/* Body */}
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
            {/* 3-dot menu */}
            <TouchableOpacity
              style={styles.dotMenuBtn}
              onPress={() => setOpenMenuId(isMenuOpen ? null : item.id)}
              activeOpacity={0.7}
            >
              <View style={styles.dotRow}>
                <View style={styles.dot} />
                <View style={styles.dot} />
                <View style={styles.dot} />
              </View>
            </TouchableOpacity>
          </View>

          <Text style={styles.cardPrice}>{item.price}</Text>

          <View style={styles.cardBottomRow}>
            <View style={[styles.catTag, { backgroundColor: catColor.bg }]}>
              <View style={[styles.catTagDot, { backgroundColor: catColor.dot }]} />
              <Text style={[styles.catTagText, { color: catColor.text }]}>{item.category}</Text>
            </View>
            <View style={[styles.statusTag, item.available ? styles.statusGreen : styles.statusGray]}>
              <Text style={[styles.statusText, item.available ? styles.statusTextGreen : styles.statusTextGray]}>
                {item.available ? 'Available' : 'Unavailable'}
              </Text>
            </View>
          </View>
        </View>

        {/* Dropdown menu */}
        {isMenuOpen && (
          <View style={styles.dropdownMenu}>
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => openEditModal(item)}
              activeOpacity={0.8}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="pencil-outline" size={14} color="#4338CA" />
              </View>
              <Text style={[styles.dropdownText, { color: '#1F2937' }]}>Edit Item</Text>
            </TouchableOpacity>
            <View style={styles.dropdownDivider} />
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => handleDelete(item)}
              activeOpacity={0.8}
            >
              <View style={[styles.dropdownIconWrap, { backgroundColor: '#FEF2F2' }]}>
                <Ionicons name="trash-outline" size={14} color="#DC2626" />
              </View>
              <Text style={[styles.dropdownText, { color: '#DC2626' }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <SafeAreaView style={styles.container} edges={['top']}>
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Menu</Text>
            <Text style={styles.headerSub}>{menuItems.length} items total</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.85}>
            <Ionicons name="add" size={18} color="#ffffff" />
            <Text style={styles.addBtnText}>Add Item</Text>
          </TouchableOpacity>
        </View>

        {/* CATEGORIES */}
        <View style={styles.catWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, selectedCategory === cat.id && styles.catChipActive]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.8}
              >
                <Ionicons name={cat.icon as any} size={14} color={selectedCategory === cat.id ? '#fff' : '#6B7280'} />
                <Text style={[styles.catText, selectedCategory === cat.id && styles.catTextActive]}>{cat.label}</Text>
                <View style={[styles.catBadge, selectedCategory === cat.id && styles.catBadgeActive]}>
                  <Text style={[styles.catBadgeText, selectedCategory === cat.id && styles.catBadgeTextActive]}>
                    {getCategoryCount(cat.id)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Dismiss dropdown on outside tap */}
        {openMenuId && (
          <TouchableOpacity
            style={StyleSheet.absoluteFillObject}
            onPress={() => setOpenMenuId(null)}
            activeOpacity={1}
          />
        )}

        {/* CONTENT */}
        {isFetching ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#111827" />
            <Text style={styles.centerText}>Loading menu...</Text>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.center}>
            <View style={styles.emptyCircle}>
              <Ionicons name="restaurant-outline" size={40} color="#9CA3AF" />
            </View>
            <Text style={styles.emptyTitle}>{error || 'No items yet'}</Text>
            <Text style={styles.emptySubtitle}>
              {error ? 'Check your server connection' : 'Tap "Add Item" to get started'}
            </Text>
            {error && (
              <TouchableOpacity style={styles.retryBtn} onPress={fetchMenuItems}>
                <Ionicons name="refresh-outline" size={15} color="#111827" />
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

      {/* ADD / EDIT MODAL */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setShowAddModal(false)}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}}>
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetTitle}>{modalMode === 'edit' ? 'Edit Item' : 'New Menu Item'}</Text>
                  <Text style={styles.sheetSubtitle}>
                    {modalMode === 'edit' ? 'Update the details below' : 'Fill in the details below'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setShowAddModal(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={18} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Photo */}
                <TouchableOpacity style={styles.photoPicker} onPress={pickImage} activeOpacity={0.8}>
                  {newItem.photo ? (
                    <>
                      <Image source={{ uri: newItem.photo }} style={styles.photoPreview} />
                      <View style={styles.photoOverlay}>
                        <View style={styles.photoOverlayBtn}>
                          <Ionicons name="camera" size={16} color="#ffffff" />
                          <Text style={styles.photoOverlayText}>Change</Text>
                        </View>
                      </View>
                    </>
                  ) : (
                    <View style={styles.photoEmpty}>
                      <View style={styles.photoIconCircle}>
                        <Ionicons name="camera-outline" size={24} color="#9CA3AF" />
                      </View>
                      <Text style={styles.photoEmptyTitle}>Add Photo</Text>
                      <Text style={styles.photoEmptyHint}>Required · Tap to upload</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Food Name */}
                <View style={styles.field}>
                  <Text style={styles.label}>Food Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Grilled Chicken"
                    placeholderTextColor="#D1D5DB"
                    value={newItem.name}
                    onChangeText={(t) => setNewItem((prev) => ({ ...prev, name: t }))}
                  />
                </View>

                {/* Category */}
                <View style={styles.field}>
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.catSelector}>
                    {['Breakfast', 'Lunch', 'Supper'].map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.catOption, newItem.category === cat && styles.catOptionActive]}
                        onPress={() => setNewItem((prev) => ({ ...prev, category: cat }))}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={cat === 'Breakfast' ? 'cafe-outline' : cat === 'Lunch' ? 'restaurant-outline' : 'moon-outline'}
                          size={14}
                          color={newItem.category === cat ? '#ffffff' : '#9CA3AF'}
                        />
                        <Text style={[styles.catOptionText, newItem.category === cat && styles.catOptionTextActive]}>
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Price */}
                <View style={styles.field}>
                  <Text style={styles.label}>Price (MWK)</Text>
                  <View style={styles.priceWrap}>
                    <Text style={styles.pricePre}>MWK</Text>
                    <TextInput
                      style={styles.priceInput}
                      placeholder="0.00"
                      placeholderTextColor="#D1D5DB"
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
                      trackColor={{ false: '#F3F4F6', true: '#111827' }}
                      thumbColor="#ffffff"
                    />
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddModal(false)}>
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
                        <Ionicons name={modalMode === 'edit' ? 'checkmark-outline' : 'add-outline'} size={17} color="#ffffff" />
                        <Text style={styles.saveText}>{modalMode === 'edit' ? 'Update Item' : 'Save Item'}</Text>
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
  container: { flex: 1, backgroundColor: '#FFFFFF' },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#111827', letterSpacing: -0.8 },
  headerSub: { fontSize: 13, color: '#9CA3AF', marginTop: 2, fontWeight: '500' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },

  // Categories
  catWrap: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  catScroll: { paddingHorizontal: 20, gap: 8 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  catChipActive: { backgroundColor: '#111827', borderColor: '#111827' },
  catText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  catTextActive: { color: '#ffffff' },
  catBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 100,
    minWidth: 20,
    alignItems: 'center',
  },
  catBadgeActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: '#6B7280' },
  catBadgeTextActive: { color: '#ffffff' },

  // List
  list: { padding: 16, paddingTop: 12 },

  // Card
  card: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'visible',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
    position: 'relative',
  },
  cardImageWrap: {
    width: 88,
    height: 88,
    borderRadius: 12,
    overflow: 'hidden',
    margin: 10,
    position: 'relative',
  },
  cardImage: { width: '100%', height: '100%' },
  cardImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  availDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  availDotGreen: { backgroundColor: '#22C55E' },
  availDotRed: { backgroundColor: '#EF4444' },

  cardBody: { flex: 1, paddingVertical: 12, paddingRight: 12, justifyContent: 'space-between' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardName: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, marginRight: 4 },

  // 3-dot menu
  dotMenuBtn: {
    padding: 6,
    borderRadius: 8,
  },
  dotRow: { flexDirection: 'column', gap: 3, alignItems: 'center' },
  dot: { width: 3.5, height: 3.5, borderRadius: 2, backgroundColor: '#9CA3AF' },

  cardPrice: { fontSize: 15, fontWeight: '800', color: '#111827', marginTop: 4 },
  cardBottomRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  catTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 100,
  },
  catTagDot: { width: 6, height: 6, borderRadius: 3 },
  catTagText: { fontSize: 11, fontWeight: '600' },
  statusTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 100,
  },
  statusGreen: { backgroundColor: '#F0FDF4' },
  statusGray: { backgroundColor: '#F9FAFB' },
  statusText: { fontSize: 11, fontWeight: '600' },
  statusTextGreen: { color: '#15803D' },
  statusTextGray: { color: '#9CA3AF' },

  // Dropdown
  dropdownMenu: {
    position: 'absolute',
    top: 38,
    right: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 999,
    minWidth: 148,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dropdownIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownText: { fontSize: 14, fontWeight: '600' },
  dropdownDivider: { height: 1, backgroundColor: '#F3F4F6', marginHorizontal: 14 },

  // States
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  centerText: { marginTop: 12, fontSize: 14, color: '#9CA3AF', fontWeight: '500' },
  emptyCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 6, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', marginBottom: 20 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: '#111827', fontWeight: '600', fontSize: 14 },

  // Modal
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingBottom: 20,
    maxHeight: '92%',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#111827', letterSpacing: -0.4 },
  sheetSubtitle: { fontSize: 13, color: '#9CA3AF', marginTop: 3 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  // Photo
  photoPicker: {
    width: '100%',
    height: 150,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  photoPreview: { width: '100%', height: '100%' },
  photoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOverlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  photoOverlayText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  photoIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  photoEmptyTitle: { fontSize: 14, fontWeight: '700', color: '#374151' },
  photoEmptyHint: { fontSize: 12, color: '#9CA3AF' },

  // Form
  field: { marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '700', color: '#374151', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.6 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  pricePre: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    backgroundColor: '#F9FAFB',
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  priceInput: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827' },
  catSelector: { flexDirection: 'row', gap: 8 },
  catOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  catOptionActive: { backgroundColor: '#111827', borderColor: '#111827' },
  catOptionText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  catOptionTextActive: { color: '#ffffff' },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleHint: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },

  // Actions
  actions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveText: { fontSize: 14, fontWeight: '700', color: '#ffffff' },
}); 