import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface MarketplaceItem {
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  categoria: string;
  fotos: string[];
  condicao: string;
  status: string;
  created_at: string;
}

export default function MeusAnunciosScreen() {
  const router = useRouter();
  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadMeusAnuncios();
  }, []);

  const loadMeusAnuncios = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const user = await AsyncStorage.getItem('user');
      
      if (user) {
        const userData = JSON.parse(user);
        
        const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/marketplace`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          const meusItens = data.filter((item: any) => item.vendedor_id === userData._id || item.vendedor_id === userData.id);
          setItems(meusItens);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar meus anúncios:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMeusAnuncios();
    setRefreshing(false);
  };

  const handleDelete = (item: MarketplaceItem) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja excluir "${item.titulo}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/marketplace/${item.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Anúncio excluído com sucesso!');
                await loadMeusAnuncios();
              } else {
                Alert.alert('Erro', 'Não foi possível excluir o anúncio');
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao excluir anúncio');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meus Anúncios</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        {items.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="file-tray-outline" size={48} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhum anúncio ainda</Text>
            <Text style={styles.emptyText}>Você ainda não criou nenhum anúncio</Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/morador/marketplace/new-item' as any)}
            >
              <Text style={styles.emptyButtonText}>Criar Primeiro Anúncio</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{items.length} {items.length === 1 ? 'anúncio' : 'anúncios'}</Text>
            
            {items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <TouchableOpacity
                  style={styles.itemContent}
                  onPress={() => router.push(`/morador/marketplace/${item.id}` as any)}
                  activeOpacity={0.7}
                >
                  {item.fotos.length > 0 ? (
                    <Image source={{ uri: item.fotos[0] }} style={styles.itemImage} />
                  ) : (
                    <View style={[styles.itemImage, styles.placeholderImage]}>
                      <Ionicons name="image-outline" size={32} color="#9CA3AF" />
                    </View>
                  )}
                  
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{item.titulo}</Text>
                    <Text style={styles.itemPrice}>R$ {item.preco.toFixed(2)}</Text>
                    
                    <View style={styles.itemFooter}>
                      <View style={styles.statusBadge}>
                        <View style={[
                          styles.statusDot,
                          { backgroundColor: item.status === 'disponivel' ? '#10B981' : '#F59E0B' }
                        ]} />
                        <Text style={styles.statusText}>
                          {item.status === 'disponivel' ? 'Disponível' : 'Reservado'}
                        </Text>
                      </View>
                      
                      <Text style={styles.itemDate}>
                        {new Date(item.created_at).toLocaleDateString('pt-BR')}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Action Buttons */}
                <View style={styles.itemActions}>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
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
  section: {
    padding: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 16,
  },
  itemCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  itemContent: {
    flexDirection: 'row',
    padding: 16,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    marginRight: 16,
  },
  placeholderImage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#BEEE02',
    marginBottom: 8,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  itemDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
    marginTop: 100,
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
    marginBottom: 24,
    textAlign: 'center',
  },
  emptyButton: {
    backgroundColor: '#BEEE02',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
});
