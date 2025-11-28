import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function PrestadorLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#BEEE02',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E7EB',
          height: 65,
          paddingBottom: 10,
          paddingTop: 10,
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
          href: '/prestador/home',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="ofertas-list"
        options={{
          title: 'Ofertas',
          href: '/prestador/ofertas-list',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="pricetag" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="pedidos-recebidos"
        options={{
          title: 'Pedidos',
          href: '/prestador/pedidos-recebidos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="receipt" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="agendamentos"
        options={{
          title: 'Agenda',
          href: '/prestador/agendamentos',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="perfil-publico"
        options={{
          title: 'Perfil',
          href: '/prestador/perfil-publico',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
