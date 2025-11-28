import React, { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

function TabBarBadge({ count }: { count: number }) {
  if (count === 0) return null;
  
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

export default function MoradorLayout() {
  const [carrinhoCount, setCarrinhoCount] = useState(0);

  useEffect(() => {
    loadCarrinhoCount();
    const interval = setInterval(loadCarrinhoCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadCarrinhoCount = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCarrinhoCount(data.total_items || 0);
      }
    } catch (error) {
      console.error('Erro ao carregar carrinho:', error);
    }
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#BEEE02',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          display: 'none', // DESABILITADO conforme solicitado
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
        headerShown: false,
        href: null,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Início',
          href: '/morador/home',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
        listeners={{
          tabPress: () => {
            loadCarrinhoCount();
          },
        }}
      />
      
      <Tabs.Screen
        name="carrinho"
        options={{
          title: 'Carrinho',
          href: '/morador/carrinho',
          tabBarIcon: ({ color, size }) => (
            <View>
              <Ionicons name="cart" size={size} color={color} />
              <TabBarBadge count={carrinhoCount} />
            </View>
          ),
        }}
        listeners={{
          tabPress: () => {
            loadCarrinhoCount();
          },
        }}
      />
      
      <Tabs.Screen
        name="meus-pedidos"
        options={{
          title: 'Pedidos',
          href: '/morador/meus-pedidos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="meus-agendamentos"
        options={{
          title: 'Agendamentos',
          href: '/morador/meus-agendamentos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          href: '/morador/perfil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
