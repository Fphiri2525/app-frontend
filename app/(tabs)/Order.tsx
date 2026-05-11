import { FlatList, Text, View, StyleSheet, TouchableOpacity, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import OrderCard from '../../components/DashBoard/orderCard';

// Define proper types for orders
type OrderStatus = 'self_delivered' | 'company_delivery' | 'delivered' | 'pending' | 'preparing' | 'ready';
type DeliveryMethod = 'self_delivered' | 'company_delivery';

interface Order {
  id: string;
  customer: string;
  total: string;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  time: string;
  items: string[];
  assignedDriver?: { id: string; name: string } | null;
}

export default function OrdersScreen() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Mock drivers list
  const drivers = [
    { id: '1', name: 'James Wilson', vehicle: 'Motorcycle', status: 'available', rating: 4.8 },
    { id: '2', name: 'Robert Chen', vehicle: 'Car', status: 'available', rating: 4.9 },
    { id: '3', name: 'Michael Brown', vehicle: 'Scooter', status: 'busy', rating: 4.7 },
    { id: '4', name: 'David Miller', vehicle: 'Motorcycle', status: 'available', rating: 4.6 },
    { id: '5', name: 'Thomas Davis', vehicle: 'Bicycle', status: 'available', rating: 4.5 },
  ];

  // Updated orders with proper typing
  const [orders, setOrders] = useState<Order[]>([
    { 
      id: '1023', 
      customer: 'John Doe', 
      total: 'MWK 8,500', 
      status: 'self_delivered', 
      deliveryMethod: 'self_delivered',
      time: '10:30 AM',
      items: ['Burger', 'Fries', 'Coke']
    },
    { 
      id: '1022', 
      customer: 'Jane Smith', 
      total: 'MWK 12,300', 
      status: 'company_delivery', 
      deliveryMethod: 'company_delivery',
      time: '10:15 AM',
      items: ['Pizza', 'Garlic Bread', 'Salad'],
      assignedDriver: null
    },
    { 
      id: '1021', 
      customer: 'Bob Johnson', 
      total: 'MWK 6,700', 
      status: 'company_delivery', 
      deliveryMethod: 'company_delivery',
      time: '9:45 AM',
      items: ['Chicken Wings', 'Dip Sauce'],
      assignedDriver: { id: '1', name: 'James Wilson' }
    },
    { 
      id: '1020', 
      customer: 'Alice Brown', 
      total: 'MWK 15,200', 
      status: 'delivered', 
      deliveryMethod: 'company_delivery',
      time: '9:20 AM',
      items: ['Family Meal', 'Dessert'],
      assignedDriver: { id: '2', name: 'Robert Chen' }
    },
    { 
      id: '1019', 
      customer: 'Mike Wilson', 
      total: 'MWK 9,800', 
      status: 'self_delivered', 
      deliveryMethod: 'self_delivered',
      time: '9:05 AM',
      items: ['Sushi Platter']
    },
  ]);

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'self_delivered', label: 'Self Delivered' },
    { id: 'company_delivery', label: 'Company Delivery' },
    { id: 'delivered', label: 'Delivered' },
  ];

  const filteredOrders = orders.filter(order => {
    if (activeFilter !== 'all' && order.status !== activeFilter) return false;
    if (searchQuery) {
      return order.id.includes(searchQuery) || 
             order.customer.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const handleAssignDriver = (order: Order) => {
    setSelectedOrder(order);
    setShowDriverModal(true);
  };

  const handleSelectDriver = (driver: any) => {
    // Update the order with the selected driver
    console.log(`Assigning driver ${driver.name} to order ${selectedOrder?.id}`);
    
    // Update the orders state immutably
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order.id === selectedOrder?.id
          ? { ...order, assignedDriver: { id: driver.id, name: driver.name } }
          : order
      )
    );
    
    setShowDriverModal(false);
    setSelectedOrder(null);
    
    // Show success message
    alert(`Driver ${driver.name} assigned to Order ${selectedOrder?.id}`);
  };

  const renderDriverItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={[
        styles.driverItem,
        item.status === 'busy' && styles.driverItemBusy
      ]}
      onPress={() => handleSelectDriver(item)}
      disabled={item.status === 'busy'}
    >
      <View style={styles.driverInfo}>
        <View style={styles.driverAvatar}>
          <Text style={styles.driverAvatarText}>
            {item.name.split(' ').map((n: string) => n[0]).join('')}
          </Text>
        </View>
        <View style={styles.driverDetails}>
          <Text style={styles.driverName}>{item.name}</Text>
          <Text style={styles.driverVehicle}>{item.vehicle}</Text>
        </View>
      </View>
      <View style={styles.driverStatus}>
        <View style={[
          styles.statusBadge,
          item.status === 'available' ? styles.statusAvailable : styles.statusBusy
        ]}>
          <Text style={styles.statusText}>
            {item.status === 'available' ? 'Available' : 'Busy'}
          </Text>
        </View>
        <View style={styles.ratingContainer}>
          <Ionicons name="star" size={14} color="#fbbf24" />
          <Text style={styles.ratingText}>{item.rating}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Orders Management</Text>
        <Text style={styles.subtitle}>Manage incoming orders</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#94a3b8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by order ID or customer..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#94a3b8" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={filters}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterButton,
                activeFilter === item.id && styles.activeFilterButton,
              ]}
              onPress={() => setActiveFilter(item.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === item.id && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filterList}
        />
      </View>

      {/* Orders Count */}
      <View style={styles.ordersCount}>
        <Text style={styles.ordersCountText}>
          {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''} found
        </Text>
      </View>

      {/* Orders List */}
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <OrderCard
            orderId={item.id}
            customerName={item.customer}
            total={item.total}
            status={item.status}
            deliveryMethod={item.deliveryMethod}
            assignedDriver={item.assignedDriver}
            time={item.time}
            items={item.items}
            onPress={() => console.log('Order details', item.id)}
            onAssignDriver={() => handleAssignDriver(item)}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color="#cbd5e1" />
            <Text style={styles.emptyText}>No orders found</Text>
          </View>
        }
      />

      {/* Driver Assignment Modal */}
      <Modal
        visible={showDriverModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowDriverModal(false);
          setSelectedOrder(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Driver</Text>
              <TouchableOpacity 
                onPress={() => {
                  setShowDriverModal(false);
                  setSelectedOrder(null);
                }}
                style={styles.modalClose}
              >
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Select a driver for Order #{selectedOrder?.id}
            </Text>

            {/* Available Drivers List */}
            <View style={styles.driversListHeader}>
              <Text style={styles.driversListTitle}>Available Drivers</Text>
              <Text style={styles.driversCount}>{drivers.filter(d => d.status === 'available').length} available</Text>
            </View>

            <FlatList
              data={drivers}
              keyExtractor={(item) => item.id}
              renderItem={renderDriverItem}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.driversList}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ... (keep all the styles as they are)
const styles = StyleSheet.create({
  // ... (all your existing styles remain the same)
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    marginHorizontal: 15,
    marginTop: 15,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1e293b',
  },
  filterContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: 10,
  },
  filterList: {
    paddingHorizontal: 15,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
  },
  activeFilterButton: {
    backgroundColor: '#3b82f6',
  },
  filterText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  activeFilterText: {
    color: '#ffffff',
  },
  ordersCount: {
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  ordersCountText: {
    fontSize: 14,
    color: '#64748b',
  },
  listContent: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  modalClose: {
    padding: 4,
  },
  modalSubtitle: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    fontSize: 14,
    color: '#64748b',
  },
  driversListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  driversListTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  driversCount: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  driversList: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  driverItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 15,
    marginVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  driverItemBusy: {
    opacity: 0.6,
    backgroundColor: '#f1f5f9',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  driverAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverAvatarText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  driverVehicle: {
    fontSize: 14,
    color: '#64748b',
  },
  driverStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  statusAvailable: {
    backgroundColor: '#d1fae5',
  },
  statusBusy: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 4,
  },
});