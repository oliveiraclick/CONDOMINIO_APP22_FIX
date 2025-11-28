import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface User {
  id: string;
  nome: string;
  email: string;
  user_type: string;
}

interface Condominio {
  id: string;
  nome: string;
  endereco: string;
  cidade: string;
  estado: string;
}

export default function AdminHomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [condominios, setCondominios] = useState<Condominio[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadUserData();
    loadCondominios();
  }, []);

  const loadUserData = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  };

  const loadCondominios = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/condominios`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setCondominios(data);
      }
    } catch (error) {
      console.error('Erro ao carregar condomínios:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCondominios();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    router.replace('/' as any);
  };

  const handleDeleteCondominio = async (id: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja excluir este condomínio?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/condominios/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Condomínio excluído!');
                await loadCondominios();
              } else {
                Alert.alert('Erro', 'Não foi possível excluir');
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao excluir condomínio');
            }
          },
        },
      ]
    );
  };

  const menuItems = [
    { title: 'Categorias', icon: 'grid-outline', route: '/admin/categorias', color: '#3B82F6' },
    { title: 'Card Groups', icon: 'apps-outline', route: '/admin/card-groups', color: '#8B5CF6' },
    { title: 'Aprovar Prestadores', icon: 'people-outline', route: '/admin/approve-prestadores', color: '#10B981' },
    { title: 'Planos', icon: 'diamond-outline', route: '/admin/planos-assinatura', color: '#F59E0B' },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Olá, Admin! 👋</Text>
          <Text style={styles.subtitle}>Painel de Controle</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={22} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Menu Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gerenciar</Text>
          <View style={styles.menuGrid}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuCard}
                onPress={() => router.push(item.route as any)}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
                  <Ionicons name={item.icon as any} size={28} color={item.color} />
                </View>
                <Text style={styles.menuTitle}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Condomínios */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Condomínios ({condominios.length})</Text>
            <TouchableOpacity style={styles.addButton}>
              <Ionicons name="add" size={20} color="#202411" />
            </TouchableOpacity>
          </View>

          {condominios.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="business-outline" size={48} color="#D0E08B" />
              </View>
              <Text style={styles.emptyTitle}>Nenhum condomínio</Text>
              <Text style={styles.emptyText}>Cadastre o primeiro condomínio</Text>
            </View>
          ) : (
            condominios.map((cond) => (
              <View key={cond.id} style={styles.condCard}>
                <View style={styles.condIcon}>
                  <Ionicons name="business" size={24} color="#202411" />
                </View>
                <View style={styles.condInfo}>
                  <Text style={styles.condNome}>{cond.nome}</Text>
                  <Text style={styles.condEndereco}>
                    {cond.endereco}, {cond.cidade} - {cond.estado}
                  </Text>
                </View>
                <View style={styles.condActions}>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="create-outline" size={20} color="#3B82F6" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.actionButton}
                    onPress={() => handleDeleteCondominio(cond.id)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    backgroundColor: '#FFFFFF',
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#BEEE02',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  menuCard: {
    width: '47%',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  menuIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
    textAlign: 'center',
  },
  condCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  condIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#D0E08B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  condInfo: {
    flex: 1,
  },
  condNome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  condEndereco: {
    fontSize: 12,
    color: '#6B7280',
  },
  condActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
  },
});
