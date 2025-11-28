import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Produto {
  id: string;
  nome: string;
  descricao: string;
  preco: number;
  categoria: string;
  fotos: string[];
  disponivel: boolean;
  tempo_preparo?: string;
}

interface User {
  id: string;
  nome: string;
  user_type: string;
}

export default function LojaHomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadUserData();
    loadProdutos();
  }, []);

  const loadUserData = async () => {
    const userData = await AsyncStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  };

  const loadProdutos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userData = await AsyncStorage.getItem('user');
      const user = JSON.parse(userData || '{}');
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos?loja_id=${user.id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setProdutos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProdutos();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    router.replace('/login' as any);
  };

  const handleToggleDisponibilidade = async (produtoId: string, currentStatus: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos/${produtoId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ disponivel: !currentStatus }),
      });

      if (response.ok) {
        loadProdutos();
      }
    } catch (error) {
      console.error('Erro ao atualizar:', error);
    }
  };

  const handleDeleteProduto = async (produtoId: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja realmente excluir este produto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos/${produtoId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Produto excluído');
                loadProdutos();
              }
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível excluir');
              console.error(error);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="storefront" size={28} color="#202411" />
          <View>
            <Text style={styles.headerTitle}>Minha Loja</Text>
            <Text style={styles.headerSubtitle}>{user?.nome}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{produtos.length}</Text>
          <Text style={styles.statLabel}>Produtos</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{produtos.filter(p => p.disponivel).length}</Text>
          <Text style={styles.statLabel}>Disponíveis</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/loja/novo-produto' as any)}
      >
        <Ionicons name="add-circle" size={24} color="#202411" />
        <Text style={styles.addButtonText}>Adicionar Novo Produto</Text>
      </TouchableOpacity>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />}
      >
        {produtos.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="fast-food-outline" size={56} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhum produto cadastrado</Text>
            <Text style={styles.emptyText}>Adicione seu primeiro produto para começar</Text>
          </View>
        ) : (
          produtos.map((produto) => (
            <View key={produto.id} style={styles.produtoCard}>
              <View style={styles.produtoHeader}>
                {produto.fotos.length > 0 ? (
                  <Image source={{ uri: produto.fotos[0] }} style={styles.produtoImage} />
                ) : (
                  <View style={styles.produtoImagePlaceholder}>
                    <Ionicons name="image-outline" size={32} color="#9ca3af" />
                  </View>
                )}
                
                <View style={styles.produtoInfo}>
                  <Text style={styles.produtoNome}>{produto.nome}</Text>
                  <Text style={styles.produtoCategoria}>{produto.categoria}</Text>
                  <Text style={styles.produtoPreco}>R$ {produto.preco.toFixed(2)}</Text>
                  {produto.tempo_preparo && (
                    <Text style={styles.produtoTempo}>⏱️ {produto.tempo_preparo}</Text>
                  )}
                </View>
              </View>

              <View style={styles.produtoActions}>
                <TouchableOpacity
                  style={[
                    styles.disponibilidadeButton,
                    produto.disponivel ? styles.disponibilidadeButtonActive : styles.disponibilidadeButtonInactive,
                  ]}
                  onPress={() => handleToggleDisponibilidade(produto.id, produto.disponivel)}
                >
                  <Ionicons
                    name={produto.disponivel ? 'checkmark-circle' : 'close-circle'}
                    size={16}
                    color="#202411"
                  />
                  <Text style={styles.disponibilidadeButtonText}>
                    {produto.disponivel ? 'Disponível' : 'Indisponível'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteProduto(produto.id)}
                >
                  <Ionicons name="trash" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
  },
  logoutButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    marginHorizontal: 24,
    marginTop: 24,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#202411',
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    marginHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 24,
  },
  addButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
    marginTop: 48,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  produtoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  produtoHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  produtoImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 12,
  },
  produtoImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  produtoInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  produtoNome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  produtoCategoria: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  produtoPreco: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  produtoTempo: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  produtoActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    marginTop: 4,
  },
  disponibilidadeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  disponibilidadeButtonActive: {
    backgroundColor: '#BEEE02',
  },
  disponibilidadeButtonInactive: {
    backgroundColor: '#9CA3AF',
  },
  disponibilidadeButtonText: {
    color: '#202411',
    fontSize: 13,
    fontWeight: '700',
  },
  deleteButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
  },
});