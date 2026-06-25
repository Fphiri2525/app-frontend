// app/(tabs)/users.tsx  (or wherever your UsersScreen lives)
import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView, Text, View, StyleSheet, TouchableOpacity,
  StatusBar, ActivityIndicator, TextInput, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { API_URL } from '../../constants/api';

// ── Type matches what GET /api/users now returns ──────────────────────────────
type User = {
  id:           string;
  fullname:     string;
  email:        string;
  role:         string;
  contact_info: string;
  status:       'active' | 'inactive';
};

export default function UsersScreen() {
  const router = useRouter();
  const [searchQuery,  setSearchQuery]  = useState('');
  const [users,        setUsers]        = useState<User[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);

  // ── Fetch users ─────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else           setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/users`);
      const data     = await response.json();

      if (!response.ok) throw new Error(data.message || `Server error: ${response.status}`);

      // Backend now returns: { id, fullname, email, contact_info, role }
      const mapped: User[] = data.data.map((u: {
        id: number | string;
        fullname:     string;
        email:        string;
        contact_info: string;
        role:         string;
      }) => ({
        id:           String(u.id),
        fullname:     u.fullname,
        email:        u.email,
        role:         u.role,
        contact_info: u.contact_info,
        status:       'active' as const,
      }));

      setUsers(mapped);

    } catch (error) {
      Alert.alert(
        'Connection Failed',
        `Cannot fetch users.\nAPI: ${API_URL}\n\nCheck:\n• Backend running on port 3000\n• Same WiFi network\n• Firewall allows port 3000`,
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ── Delete user ─────────────────────────────────────────────────────────────
  const handleDelete = (user: User) => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.fullname}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              const res  = await fetch(`${API_URL}/api/users/${user.id}`, { method: 'DELETE' });
              const data = await res.json();
              if (!res.ok) throw new Error(data.message);
              setUsers((prev) => prev.filter((u) => u.id !== user.id));
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete user.');
            }
          },
        },
      ],
    );
  };

  // ── Search filter ───────────────────────────────────────────────────────────
  const filtered = users.filter((u) =>
    u.fullname.toLowerCase().includes(searchQuery.toLowerCase())     ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())        ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())         ||
    u.contact_info.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // ── UI ──────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Sticky header */}
      <SafeAreaView edges={['top']} style={styles.stickyHeader}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.title}>User Management</Text>
            <Text style={styles.subtitle}>Manage restaurant staff accounts</Text>
          </View>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => fetchUsers(true)} activeOpacity={0.7}>
            <Ionicons name="refresh-outline" size={20} color="#555" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchUsers(true)} colors={['#F05A1A']} tintColor="#F05A1A" />}
      >
        {/* Stats */}
        <View style={styles.statsContainer}>
          {[
            { label: 'Total Users', value: users.length },
            { label: 'Active',      value: users.filter((u) => u.status === 'active').length },
            { label: 'Inactive',    value: users.filter((u) => u.status === 'inactive').length },
          ].map((s, i, arr) => (
            <View key={s.label} style={[styles.statCard, i < arr.length - 1 && styles.statCardBorder]}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInput}>
            <Ionicons name="search-outline" size={18} color="#888" />
            <TextInput
              style={styles.searchText}
              placeholder="Search by name, email, role…"
              placeholderTextColor="#aaa"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color="#aaa" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Add User button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/add-user' as any)}
          activeOpacity={0.8}
        >
          <Ionicons name="person-add-outline" size={20} color="#fff" />
          <Text style={styles.addButtonText}>Add New User</Text>
        </TouchableOpacity>

        {/* User list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Users ({filtered.length})</Text>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color="#F05A1A" />
              <Text style={styles.loadingText}>Loading users…</Text>
            </View>
          ) : filtered.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Ionicons name="people-outline" size={48} color="#ddd" />
              <Text style={styles.emptyText}>
                {searchQuery ? 'No users match your search' : 'No users found'}
              </Text>
            </View>
          ) : (
            filtered.map((user) => (
              <View key={user.id} style={styles.userCard}>
                {/* Avatar */}
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user.fullname.charAt(0).toUpperCase()}
                  </Text>
                </View>

                {/* Info */}
                <View style={styles.userInfo}>
                  <View style={styles.userHeader}>
                    <Text style={styles.userName} numberOfLines={1}>{user.fullname}</Text>
                    <View style={styles.rolePill}>
                      <Text style={styles.roleText}>{user.role}</Text>
                    </View>
                  </View>

                  <View style={styles.detailRow}>
                    <Ionicons name="mail-outline" size={13} color="#888" />
                    <Text style={styles.detailText} numberOfLines={1}>{user.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="call-outline" size={13} color="#888" />
                    <Text style={styles.detailText}>{user.contact_info}</Text>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() => router.push(`/edit-user/${user.id}` as any)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="create-outline" size={17} color="#2563EB" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(user)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={17} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#ffffff' },
  stickyHeader: {
    backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2, zIndex: 100,
  },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  title:         { fontSize: 22, fontWeight: '700', color: '#000' },
  subtitle:      { fontSize: 13, color: '#666', marginTop: 2 },
  refreshBtn:    { padding: 6 },
  scrollContent: { flexGrow: 1 },

  // Stats
  statsContainer: {
    flexDirection: 'row', margin: 16, borderRadius: 12,
    borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc', overflow: 'hidden',
  },
  statCard:       { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statCardBorder: { borderRightWidth: 1, borderRightColor: '#e2e8f0' },
  statValue:      { fontSize: 26, fontWeight: '800', color: '#111' },
  statLabel:      { fontSize: 12, color: '#666', fontWeight: '500', marginTop: 2 },

  // Search
  searchContainer: { paddingHorizontal: 16, marginBottom: 12 },
  searchInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#f8f8f8', borderWidth: 1, borderColor: '#e0e0e0',
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11,
  },
  searchText: { flex: 1, fontSize: 14, color: '#111', padding: 0 },

  // Add button
  addButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#F05A1A', borderRadius: 10, paddingVertical: 13,
    marginHorizontal: 16, marginBottom: 20,
  },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  // Section
  section:      { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: 14 },

  // Loading / empty
  loadingWrap: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  loadingText: { fontSize: 14, color: '#888' },
  emptyWrap:   { alignItems: 'center', paddingVertical: 50, gap: 10 },
  emptyText:   { fontSize: 14, color: '#aaa' },

  // User card
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#ebebeb',
    borderRadius: 12, padding: 14, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1,
  },
  avatar:     { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: '#F05A1A' },

  userInfo:   { flex: 1, gap: 4 },
  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userName:   { fontSize: 15, fontWeight: '600', color: '#111', flex: 1 },
  rolePill:   { backgroundColor: '#FFF0EB', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  roleText:   { fontSize: 10, fontWeight: '700', color: '#F05A1A', textTransform: 'capitalize' },

  detailRow:  { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { fontSize: 12, color: '#666', flex: 1 },

  actions:   { gap: 8 },
  editBtn:   { padding: 7, borderRadius: 8, borderWidth: 1, borderColor: '#DBEAFE', backgroundColor: '#EFF6FF' },
  deleteBtn: { padding: 7, borderRadius: 8, borderWidth: 1, borderColor: '#FEE2E2', backgroundColor: '#FFF5F5' },
});