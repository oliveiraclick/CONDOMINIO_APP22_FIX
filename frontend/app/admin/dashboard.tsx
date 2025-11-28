import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Stats {
  total_condominios: number;
  total_moradores: number;
  total_prestadores: number;
  pending_prestadores: number;
  total_service_requests: number;
  pending_requests: number;
  completed_requests: number;
}

export default function AdminDashboardScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/dashboard/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
      >
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#F9FAFB' }]}>
            <Ionicons name="business" size={32} color="#202411" />
            <Text style={styles.statNumber}>{stats?.total_condominios || 0}</Text>
            <Text style={styles.statLabel}>Condomínios</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#F9FAFB' }]}>
            <Ionicons name="people" size={32} color="#202411" />
            <Text style={styles.statNumber}>{stats?.total_moradores || 0}</Text>
            <Text style={styles.statLabel}>Moradores</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#BEEE02' }]}>
            <Ionicons name="construct" size={32} color="#202411" />
            <Text style={styles.statNumber}>{stats?.total_prestadores || 0}</Text>
            <Text style={styles.statLabel}>Prestadores</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#D0E08B' }]}>
            <Ionicons name="time" size={32} color="#202411" />
            <Text style={styles.statNumber}>{stats?.pending_prestadores || 0}</Text>
            <Text style={styles.statLabel}>Pendentes</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Solicitações</Text>
          
          <View style={styles.row}>
            <View style={styles.infoCard}>
              <Text style={styles.infoNumber}>{stats?.total_service_requests || 0}</Text>
              <Text style={styles.infoLabel}>Total</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoNumber}>{stats?.pending_requests || 0}</Text>
              <Text style={styles.infoLabel}>Pendentes</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoNumber}>{stats?.completed_requests || 0}</Text>
              <Text style={styles.infoLabel}>Concluídas</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ações Rápidas</Text>
          
          {stats && stats.pending_prestadores > 0 && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: '#BEEE02' }]}
              onPress={() => router.push('/admin/approve-prestadores' as any)}
            >
              <View style={styles.actionButtonLeft}>
                <Ionicons name="checkmark-circle" size={24} color="#202411" />
                <Text style={styles.actionButtonText}>Aprovar Prestadores</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{stats.pending_prestadores}</Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB' }]}
            onPress={() => router.push('/admin/home' as any)}
          >
            <View style={styles.actionButtonLeft}>
              <Ionicons name="business" size={24} color="#202411" />
              <Text style={styles.actionButtonText}>Gerenciar Condomínios</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#202411" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB' }]}
            onPress={() => router.push('/admin/users' as any)}
          >
            <View style={styles.actionButtonLeft}>
              <Ionicons name="people" size={24} color="#202411" />
              <Text style={styles.actionButtonText}>Ver Todos os Usuários</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#202411" />
          </TouchableOpacity>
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
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  content: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 24,
    gap: 16,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#202411',
    marginTop: 12,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 6,
    fontWeight: '500',
  },
  actionButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionButtonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
  },
  badge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
