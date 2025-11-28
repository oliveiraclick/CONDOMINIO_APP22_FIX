import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Stats {
  totalOfertas: number;
  ofertasAtivas: number;
  totalPosts: number;
  totalFotos: number;
  totalPedidos: number;
  pedidosPendentes: number;
  totalAgendamentos: number;
  progressoPerfil: number;
  carrinhoAtivo: boolean;
}

export default function DashboardScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({
    totalOfertas: 0,
    ofertasAtivas: 0,
    totalPosts: 0,
    totalFotos: 0,
    totalPedidos: 0,
    pedidosPendentes: 0,
    totalAgendamentos: 0,
    progressoPerfil: 0,
    carrinhoAtivo: false,
  });
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userData = await AsyncStorage.getItem('user');
      
      if (userData) {
        const user = JSON.parse(userData);
        setUserName(user.nome || 'Prestador');
      }

      // Carregar todas as estatísticas em paralelo
      const [ofertas, posts, galeria, pedidos, agendamentos, progresso] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/posts`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/galeria`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/pedidos/prestador`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=pendente`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : []),
        
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/progresso-cadastro`, {
          headers: { 'Authorization': `Bearer ${token}` },
        }).then(r => r.ok ? r.json() : { porcentagem: 0 }),
      ]);

      const ofertasAtivas = ofertas.filter((o: any) => o.ativo).length;
      const pedidosPendentes = pedidos.filter((p: any) => p.status === 'pendente').length;

      setStats({
        totalOfertas: ofertas.length,
        ofertasAtivas: ofertasAtivas,
        totalPosts: posts.length,
        totalFotos: galeria.length,
        totalPedidos: pedidos.length,
        pedidosPendentes: pedidosPendentes,
        totalAgendamentos: agendamentos.length,
        progressoPerfil: progresso.porcentagem || 0,
        carrinhoAtivo: userData ? JSON.parse(userData).carrinho_ativo : false,
      });
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ icon, title, value, subtitle, color, onPress }: any) => (
    <TouchableOpacity 
      style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.statHeader}>
        <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={24} color={color} />
        </View>
        <Text style={styles.statValue}>{value}</Text>
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Dashboard</Text>
        <TouchableOpacity onPress={loadDashboardData} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Saudação */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Olá, {userName}! 👋</Text>
          <Text style={styles.welcomeSubtext}>Aqui está um resumo do seu negócio</Text>
        </View>

        {/* Progresso do Perfil */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Perfil Completo</Text>
            <Text style={styles.progressPercentage}>{stats.progressoPerfil}%</Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View 
              style={[
                styles.progressBar, 
                { width: `${stats.progressoPerfil}%` }
              ]} 
            />
          </View>
          {stats.progressoPerfil < 100 && (
            <TouchableOpacity 
              style={styles.completeButton}
              onPress={() => router.push('/prestador/editar-cadastro')}
            >
              <Text style={styles.completeButtonText}>Completar Perfil</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Status do Carrinho */}
        {stats.carrinhoAtivo && (
          <View style={styles.alertCard}>
            <Ionicons name="cart" size={24} color="#10B981" />
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>🟢 Carrinho Ativo</Text>
              <Text style={styles.alertText}>Clientes podem fazer pedidos dos seus produtos</Text>
            </View>
          </View>
        )}

        {/* Grid de Estatísticas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Visão Geral</Text>
          
          <View style={styles.statsGrid}>
            <StatCard
              icon="checkmark-circle"
              title="Perfil"
              value={`${stats.progressoPerfil}%`}
              subtitle="Completo"
              color={stats.progressoPerfil === 100 ? '#10B981' : '#F59E0B'}
              onPress={() => router.push('/prestador/editar-cadastro')}
            />

            <StatCard
              icon="pricetag"
              title="Ofertas"
              value={stats.totalOfertas}
              subtitle={`${stats.ofertasAtivas} ativas`}
              color="#3B82F6"
              onPress={() => router.push('/prestador/ofertas-list')}
            />

            <StatCard
              icon="calendar"
              title="Agendamentos"
              value={stats.totalAgendamentos}
              subtitle="Pendentes"
              color="#10B981"
              onPress={() => router.push('/prestador/meus-horarios')}
            />

            <StatCard
              icon="cart"
              title="Pedidos"
              value={stats.totalPedidos}
              subtitle={stats.pedidosPendentes > 0 ? `${stats.pedidosPendentes} pendentes` : 'Nenhum pendente'}
              color="#F59E0B"
              onPress={() => router.push('/prestador/meus-pedidos')}
            />

            <StatCard
              icon="newspaper"
              title="Posts"
              value={stats.totalPosts}
              subtitle="Publicados"
              color="#8B5CF6"
              onPress={() => router.push('/prestador/posts-list')}
            />

            <StatCard
              icon="images"
              title="Galeria"
              value={stats.totalFotos}
              subtitle="Fotos"
              color="#EC4899"
              onPress={() => router.push('/prestador/galeria-list')}
            />
          </View>
        </View>

        {/* Ações Rápidas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ações Rápidas</Text>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/prestador/oferta-form')}
          >
            <Ionicons name="add-circle" size={24} color="#202411" />
            <Text style={styles.actionButtonText}>Adicionar Nova Oferta</Text>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/prestador/post-form')}
          >
            <Ionicons name="megaphone" size={24} color="#202411" />
            <Text style={styles.actionButtonText}>Criar Novo Post</Text>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/prestador/galeria-form')}
          >
            <Ionicons name="camera" size={24} color="#202411" />
            <Text style={styles.actionButtonText}>Adicionar Foto à Galeria</Text>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => router.push('/prestador/configurar-agenda')}
          >
            <Ionicons name="time" size={24} color="#202411" />
            <Text style={styles.actionButtonText}>Configurar Horários</Text>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: '#BEEE02' }]}
            onPress={() => router.push('/prestador/perfil-publico')}
          >
            <Ionicons name="eye" size={24} color="#202411" />
            <Text style={styles.actionButtonText}>Ver Perfil Público</Text>
            <Ionicons name="chevron-forward" size={20} color="#202411" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 100 }} />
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
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  refreshButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
  },
  welcomeContainer: {
    padding: 24,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#6B7280',
  },
  progressCard: {
    margin: 24,
    padding: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#BEEE02',
    borderRadius: 4,
  },
  completeButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  completeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#10B981',
    gap: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#065F46',
    marginBottom: 4,
  },
  alertText: {
    fontSize: 13,
    color: '#047857',
  },
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#202411',
  },
  statTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#202411',
  },
});
