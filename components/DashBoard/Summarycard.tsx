import { View, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useState } from 'react';

interface SummaryCardProps {
  title: string;
  value: string;
  onPress?: () => void;
  cardStyle?: ViewStyle;
  titleStyle?: TextStyle;
  valueStyle?: TextStyle;
}

export default function SummaryCard({ 
  title, 
  value, 
  onPress,
  cardStyle,
  titleStyle,
  valueStyle,
}: SummaryCardProps) {
  const [isPressed, setIsPressed] = useState(false);

  const handlePressIn = () => {
    setIsPressed(true);
  };

  const handlePressOut = () => {
    setIsPressed(false);
  };

  const handlePress = () => {
    if (onPress) {
      onPress();
    }
  };

  return (
    <TouchableOpacity 
      style={[
        styles.card,
        cardStyle, // Apply custom card style
        isPressed && styles.cardPressed
      ]} 
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.9}
    >
      <Text style={[
        styles.value,
        valueStyle, // Apply custom value style
      ]}>{value}</Text>
      <Text style={[
        styles.title,
        titleStyle, // Apply custom title style
        isPressed && styles.titlePressed
      ]}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e6f0ff',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
    minHeight: 90,
  },
  cardPressed: {
    backgroundColor: '#f0f7ff',
    borderColor: '#3b82f6',
    borderWidth: 1.5,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  value: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  title: {
    fontSize: 12,
    color: '#000000',
    marginTop: 6,
    textAlign: 'center',
    opacity: 0.7,
  },
  titlePressed: {
    color: '#3b82f6',
    fontWeight: '600',
    opacity: 1,
  },
});