import { ScrollView, Text, View, StyleSheet, TouchableOpacity, Switch, TextInput, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [businessHours, setBusinessHours] = useState({ open: '08:00', close: '22:00' });
  const [deliveryFee, setDeliveryFee] = useState('1500');
  
  // New User Form State
  const [showUserModal, setShowUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    role: '',
    contactNumber: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState('');
  const [showRolePicker, setShowRolePicker] = useState(false);

  const roles = ['Manager', 'Chef', 'Waiter', 'Delivery Driver', 'Cashier'];

  const menuItems = [
    { icon: 'person', title: 'Profile Settings', subtitle: 'Update your profile information' },
    { icon: 'time', title: 'Business Hours', subtitle: 'Set opening and closing times' },
    { icon: 'bicycle', title: 'Delivery Settings', subtitle: 'Delivery fees and zones' },
    { icon: 'notifications', title: 'Notifications', subtitle: 'Manage notification preferences' },
    { icon: 'shield-checkmark', title: 'Security', subtitle: 'Change password and security' },
    { icon: 'help-circle', title: 'Help & Support', subtitle: 'Get help and contact support' },
    { icon: 'document-text', title: 'Terms & Privacy', subtitle: 'View terms and privacy policy' },
  ];

  const handleLogout = () => {
    console.log('Logging out...');
  };

  const handleAddUser = () => {
    if (!newUser.name || !selectedRole || !newUser.contactNumber || !newUser.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Add your user creation logic here
    console.log('Creating user:', { ...newUser, role: selectedRole });
    Alert.alert('Success', 'User added successfully!');
    
    // Reset form
    setNewUser({ name: '', role: '', contactNumber: '', password: '' });
    setSelectedRole('');
    setShowUserModal(false);
  };

  const handleCancelAddUser = () => {
    setNewUser({ name: '', role: '', contactNumber: '', password: '' });
    setSelectedRole('');
    setShowUserModal(false);
  };

  const renderMenuItem = (item: any, index: number) => (
    <TouchableOpacity key={index} style={styles.menuItem}>
      <View style={styles.menuIconContainer}>
        <Ionicons name={item.icon} size={22} color="#3b82f6" />
      </View>
      <View style={styles.menuContent}>
        <Text style={styles.menuTitle}>{item.title}</Text>
        <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color="#ffffff" />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>Manager Name</Text>
            <Text style={styles.profileRole}>Restaurant Manager</Text>
            <Text style={styles.profileEmail}>manager@restaurant.com</Text>
          </View>
          <TouchableOpacity style={styles.editProfileButton}>
            <Ionicons name="pencil" size={16} color="#3b82f6" />
          </TouchableOpacity>
        </View>

        {/* Quick Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Settings</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="notifications" size={20} color="#475569" />
              <Text style={styles.settingText}>Push Notifications</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#cbd5e1', true: '#86efac' }}
              thumbColor={notifications ? '#22c55e' : '#f1f5f9'}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="moon" size={20} color="#475569" />
              <Text style={styles.settingText}>Dark Mode</Text>
            </View>
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{ false: '#cbd5e1', true: '#86efac' }}
              thumbColor={darkMode ? '#22c55e' : '#f1f5f9'}
            />
          </View>
        </View>

        {/* User Management Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>User Management</Text>
            <TouchableOpacity 
              style={styles.addUserButton}
              onPress={() => setShowUserModal(true)}
            >
              <Ionicons name="person-add" size={18} color="#ffffff" />
              <Text style={styles.addUserButtonText}>Add User</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Business Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Business Settings</Text>
          
          <View style={styles.businessSetting}>
            <Text style={styles.businessLabel}>Business Hours</Text>
            <View style={styles.timeInputs}>
              <View style={styles.timeInput}>
                <TextInput
                  style={styles.input}
                  value={businessHours.open}
                  onChangeText={(text) => setBusinessHours(prev => ({ ...prev, open: text }))}
                  placeholder="08:00"
                />
                <Text style={styles.timeLabel}>Open</Text>
              </View>
              <Text style={styles.timeSeparator}>-</Text>
              <View style={styles.timeInput}>
                <TextInput
                  style={styles.input}
                  value={businessHours.close}
                  onChangeText={(text) => setBusinessHours(prev => ({ ...prev, close: text }))}
                  placeholder="22:00"
                />
                <Text style={styles.timeLabel}>Close</Text>
              </View>
            </View>
          </View>

          <View style={styles.businessSetting}>
            <Text style={styles.businessLabel}>Delivery Fee (MWK)</Text>
            <View style={styles.deliveryInput}>
              <TextInput
                style={styles.input}
                value={deliveryFee}
                onChangeText={setDeliveryFee}
                keyboardType="numeric"
                placeholder="1500"
              />
              <Text style={styles.currency}>MWK</Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {menuItems.map(renderMenuItem)}
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={20} color="#ef4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.version}>
          <Text style={styles.versionText}>Manager Dashboard v1.0.0</Text>
        </View>
      </ScrollView>

      {/* Add User Modal */}
      <Modal
        visible={showUserModal}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCancelAddUser}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New User</Text>
              <TouchableOpacity onPress={handleCancelAddUser}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Name Input */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter full name"
                    value={newUser.name}
                    onChangeText={(text) => setNewUser(prev => ({ ...prev, name: text }))}
                  />
                </View>
              </View>

              {/* Role Picker */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Role</Text>
                <TouchableOpacity 
                  style={styles.roleSelector}
                  onPress={() => setShowRolePicker(!showRolePicker)}
                >
                  <Ionicons name="briefcase-outline" size={20} color="#64748b" style={styles.inputIcon} />
                  <Text style={[styles.roleSelectorText, !selectedRole && styles.placeholderText]}>
                    {selectedRole || 'Select a role'}
                  </Text>
                  <Ionicons name={showRolePicker ? "chevron-up" : "chevron-down"} size={20} color="#64748b" />
                </TouchableOpacity>

                {showRolePicker && (
                  <View style={styles.rolePickerContainer}>
                    {roles.map((role, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.roleOption}
                        onPress={() => {
                          setSelectedRole(role);
                          setShowRolePicker(false);
                        }}
                      >
                        <Text style={[
                          styles.roleOptionText,
                          selectedRole === role && styles.roleOptionTextActive
                        ]}>
                          {role}
                        </Text>
                        {selectedRole === role && (
                          <Ionicons name="checkmark" size={20} color="#3b82f6" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Contact Number Input */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Contact Number</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="call-outline" size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter contact number"
                    value={newUser.contactNumber}
                    onChangeText={(text) => setNewUser(prev => ({ ...prev, contactNumber: text }))}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={styles.formGroup}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter password"
                    value={newUser.password}
                    onChangeText={(text) => setNewUser(prev => ({ ...prev, password: text }))}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons 
                      name={showPassword ? "eye-outline" : "eye-off-outline"} 
                      size={20} 
                      color="#64748b" 
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={handleCancelAddUser}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.submitButton}
                  onPress={handleAddUser}
                >
                  <Ionicons name="person-add" size={18} color="#ffffff" />
                  <Text style={styles.submitButtonText}>Add User</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  profileHeader: {
    backgroundColor: '#ffffff',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 2,
  },
  profileRole: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 2,
  },
  profileEmail: {
    fontSize: 14,
    color: '#3b82f6',
  },
  editProfileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    backgroundColor: '#ffffff',
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  addUserButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 16,
  },
  addUserButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingText: {
    fontSize: 16,
    color: '#475569',
  },
  businessSetting: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  businessLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#475569',
    marginBottom: 12,
  },
  timeInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1e293b',
  },
  timeLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  timeSeparator: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: 'bold',
  },
  deliveryInput: {
    position: 'relative',
  },
  currency: {
    position: 'absolute',
    right: 16,
    top: 12,
    fontSize: 16,
    color: '#64748b',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    marginTop: 16,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
  },
  version: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  versionText: {
    fontSize: 14,
    color: '#94a3b8',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  formInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1e293b',
  },
  roleSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  roleSelectorText: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
    marginLeft: 10,
  },
  placeholderText: {
    color: '#94a3b8',
  },
  rolePickerContainer: {
    marginTop: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  roleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  roleOptionText: {
    fontSize: 16,
    color: '#475569',
  },
  roleOptionTextActive: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});