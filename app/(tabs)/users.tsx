import {
  ScrollView,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';

type User = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  contactInfo: string;
  status: 'active' | 'inactive';
};

export default function UsersScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [addUserPressed, setAddUserPressed] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const API_URL = 'http://192.168.86.144:3000'; // Same as AddUserScreen

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const endpoint = `${API_URL}/api/users`; // Match AddUserScreen URL
        console.log('📡 Fetching users from:', endpoint);

        const response = await fetch(endpoint);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || `Server error: ${response.status}`);
        }

        const mappedUsers = data.data.map((user: any) => ({
          id: String(user.id),
          fullName: user.fullname,
          email: user.email,
          role: user.role,
          contactInfo: user.contact_info,
          status: 'active', // adjust if DB has status
        }));

        setUsers(mappedUsers);
      } catch (error) {
        console.error('❌ Error fetching users:', error);
        Alert.alert(
          'Connection Failed',
          'Cannot fetch users. Please check:\n' +
          '• Backend server is running on port 3000\n' +
          '• Phone and computer on same WiFi\n' +
          '• Firewall allows port 3000\n' +
          `• API URL: ${API_URL}`
        );
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  const filteredUsers = users.filter(user =>
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <SafeAreaView edges={['top']} style={styles.stickyHeader}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>User Management</Text>
          <Text style={styles.subtitle}>Manage restaurant staff accounts</Text>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{users.length}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{users.filter(u => u.status === 'active').length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{users.filter(u => u.status === 'inactive').length}</Text>
            <Text style={styles.statLabel}>Inactive</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInput}>
            <Ionicons name="search" size={20} color="#666" />
            <TextInput
              placeholder="Search users by name, email, or role..."
              placeholderTextColor="#666"
              style={{ marginLeft: 8, flex: 1 }}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Add User Button */}
        <TouchableOpacity
          style={[styles.addButton, addUserPressed && styles.addButtonPressed]}
          onPress={() => router.push('/add-user' as any)}
          onPressIn={() => setAddUserPressed(true)}
          onPressOut={() => setAddUserPressed(false)}
        >
          <Ionicons name="person-add" size={22} color={addUserPressed ? '#fff' : '#3b82f6'} />
          <Text style={[styles.addButtonText, addUserPressed && styles.addButtonTextPressed]}>
            Add New User
          </Text>
        </TouchableOpacity>

        {/* Users List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Users ({filteredUsers.length})</Text>

          {loading ? (
            <ActivityIndicator size="large" color="#3b82f6" />
          ) : filteredUsers.map((user) => (
            <View key={user.id} style={styles.userCard}>
              <View style={styles.userInfo}>
                <View style={styles.userHeader}>
                  <Text style={styles.userName}>{user.fullName}</Text>
                  <View style={[styles.statusBadge, user.status === 'active' ? styles.activeBadge : styles.inactiveBadge]}>
                    <Text style={styles.statusText}>{user.status}</Text>
                  </View>
                </View>

                <View style={styles.userDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="mail-outline" size={14} color="#666" />
                    <Text style={styles.detailText}>{user.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="briefcase-outline" size={14} color="#666" />
                    <Text style={styles.detailText}>{user.role}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Ionicons name="call-outline" size={14} color="#666" />
                    <Text style={styles.detailText}>{user.contactInfo}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.userActions}>
                <TouchableOpacity style={styles.editButton}>
                  <Ionicons name="create-outline" size={18} color="#3b82f6" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteButton}>
                  <Ionicons name="trash-outline" size={18} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
}

// ---------- Styles (same as your original) ----------
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  stickyHeader: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    elevation: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    zIndex: 1000,
  },
  headerContent: { paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#000000' },
  subtitle: { fontSize: 13, color: '#666666', marginTop: 2 },
  scrollContent: { flexGrow: 1, paddingBottom: 80 },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#f8fafc',
    margin: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statCard: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 24, fontWeight: '700', color: '#000000', marginBottom: 4 },
  statLabel: { fontSize: 12, color: '#666666', fontWeight: '500' },
  searchContainer: { paddingHorizontal: 16, marginBottom: 16 },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#3b82f6',
    borderRadius: 8,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 20,
  },
  addButtonPressed: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  addButtonText: { color: '#3b82f6', fontSize: 16, fontWeight: '600', marginLeft: 8 },
  addButtonTextPressed: { color: '#ffffff' },
  section: { marginTop: 6, paddingHorizontal: 16, paddingVertical: 10 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#000000', marginBottom: 16 },
  userCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  userInfo: { flex: 1 },
  userHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  userName: { fontSize: 16, fontWeight: '600', color: '#000000', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, marginLeft: 8 },
  activeBadge: { backgroundColor: '#dcfce7' },
  inactiveBadge: { backgroundColor: '#fee2e2' },
  statusText: { fontSize: 10, fontWeight: '600', textTransform: 'uppercase' },
  userDetails: { gap: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center' },
  detailText: { fontSize: 13, color: '#666666', marginLeft: 8 },
  userActions: { flexDirection: 'row', gap: 8 },
  editButton: { padding: 6, borderRadius: 6, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#ffffff' },
  deleteButton: { padding: 6, borderRadius: 6, borderWidth: 1, borderColor: '#fee2e2', backgroundColor: '#ffffff' },
  bottomPadding: { height: 80 },
});
  