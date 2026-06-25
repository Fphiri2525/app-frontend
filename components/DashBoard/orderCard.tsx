import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface OrderItem {
  menu_id?: number;
  name: string;
  category?: string;
  quantity: number;
  price?: string | number;
}

interface OrderCardProps {
  orderId: string;
  customerName: string;
  total: string;
  status: 'self_delivered' | 'company_delivery' | 'delivered' | 'pending' | 'preparing' | 'ready'; // Added old statuses for backward compatibility
  deliveryMethod?: 'self_delivered' | 'company_delivery';
  assignedDriver?: { id: string; name: string } | null;
  time: string;
  items?: OrderItem[];
  onPress: () => void;
  onAssignDriver?: () => void;
}

export default function OrderCard({
  orderId,
  customerName,
  total,
  status,
  deliveryMethod,
  assignedDriver,
  time,
  items = [], // Default to empty array
  onPress,
  onAssignDriver
}: OrderCardProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'self_delivered':
      case 'pending': // Keep old status for backward compatibility
        return '#f59e0b'; // Amber
      case 'company_delivery':
      case 'preparing': // Keep old status for backward compatibility
        return '#3b82f6'; // Blue
      case 'delivered':
        return '#10b981'; // Green
      case 'ready':
        return '#8b5cf6'; // Purple (for backward compatibility)
      default:
        return '#64748b';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'self_delivered':
        return 'Self Delivered';
      case 'pending':
        return 'Pending';
      case 'company_delivery':
        return 'Company Delivery';
      case 'preparing':
        return 'Preparing';
      case 'delivered':
        return 'Delivered';
      case 'ready':
        return 'Ready';
      default:
        return status;
    }
  };

  const getDeliveryMethodText = () => {
    if (deliveryMethod === 'self_delivered') return 'Self Pickup';
    if (deliveryMethod === 'company_delivery') return 'Home Delivery';
    return 'Delivery';
  };

  const getDeliveryMethodIcon = () => {
    if (deliveryMethod === 'self_delivered') return 'person-outline';
    if (deliveryMethod === 'company_delivery') return 'car-outline';
    return 'cube-outline';
  };

  const hasItems = items && items.length > 0;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress}>
      {/* Order Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.orderId}>Order #{orderId}</Text>
          <Text style={styles.customerName}>{customerName}</Text>
        </View>
        <View style={styles.timeContainer}>
          <Ionicons name="time-outline" size={14} color="#64748b" />
          <Text style={styles.timeText}>{time}</Text>
        </View>
      </View>

      {/* Order Details */}
      <View style={styles.details}>
        <View style={styles.itemsHeaderRow}>
          <Text style={styles.itemsLabel}>ITEMS</Text>
          <Text style={styles.total}>{total}</Text>
        </View>

        {hasItems ? (
          <View style={styles.itemsList}>
            {items.map((item, idx) => (
              <View
                key={item.menu_id != null ? `${item.menu_id}-${idx}` : idx}
                style={styles.itemRow}
              >
                <View style={styles.itemQtyBadge}>
                  <Text style={styles.itemQtyText}>{item.quantity ?? 1}</Text>
                </View>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.name ?? 'Item'}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.noItemsText}>No items</Text>
        )}
      </View>

      {/* Delivery Method - Only show if deliveryMethod exists */}
      {deliveryMethod && (
        <View style={styles.deliveryContainer}>
          <View style={styles.deliveryMethod}>
            <Ionicons name={getDeliveryMethodIcon()} size={16} color="#3b82f6" />
            <Text style={styles.deliveryMethodText}>{getDeliveryMethodText()}</Text>
          </View>
          
          {deliveryMethod === 'company_delivery' && assignedDriver && (
            <View style={styles.assignedDriver}>
              <Ionicons name="person-circle-outline" size={14} color="#64748b" />
              <Text style={styles.driverText}>{assignedDriver.name}</Text>
            </View>
          )}
        </View>
      )}

      {/* Status and Actions */}
      <View style={styles.footer}>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor() + '20' }]}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>

        {deliveryMethod === 'company_delivery' && 
         (status === 'company_delivery' || status === 'preparing') && 
         !assignedDriver && 
         onAssignDriver && (
          <TouchableOpacity style={styles.assignButton} onPress={onAssignDriver}>
            <Ionicons name="person-add-outline" size={16} color="#ffffff" />
            <Text style={styles.assignButtonText}>Assign Driver</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 14,
    color: '#475569',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 4,
  },
  details: {
    marginBottom: 12,
  },
  itemsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.6,
  },
  itemsList: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemQtyBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 4,
    borderRadius: 6,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  itemQtyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '500',
  },
  noItemsText: {
    fontSize: 13,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  total: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  deliveryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  deliveryMethod: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryMethodText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
    marginLeft: 6,
  },
  assignedDriver: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  assignButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  assignButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
});