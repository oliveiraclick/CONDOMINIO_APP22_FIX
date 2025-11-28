import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface CarrinhoItem {
  id: string;
  produto_nome: string;
  produto_preco: number;
  produto_foto?: string;
  quantidade: number;
  subtotal: number;
}

export default function CarrinhoScreen() {
  const router = useRouter();
  const [items, setItems] = useState<CarrinhoItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCarrinho();
  }, []);

  const loadCarrinho = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setItems(data.items);
        setTotal(data.total);
      }
    } catch (error) {
      console.error('Erro ao carregar carrinho:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateQuantidade = async (itemId: string, novaQuantidade: number) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ quantidade: novaQuantidade })
      });

      if (response.ok) {
        loadCarrinho();
      }
    } catch (error) {
      console.error('Erro ao atualizar quantidade:', error);
    }
  };

  const removeItem = async (itemId: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        loadCarrinho();
      }
    } catch (error) {
      console.error('Erro ao remover item:', error);
    }
  };

  const finalizarCompra = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/carrinho/finalizar`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        Alert.alert(
          'Pedido Realizado!',
          'Seu pedido foi enviado para o prestador',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível finalizar o pedido');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Carregando carrinho...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Meu Carrinho</Text>
        <View style={{ width: 40 }} />
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color="#9CA3AF" />
          <Text style={styles.emptyText}>Carrinho vazio</Text>
          <Text style={styles.emptySubtext}>Adicione produtos para começar</Text>
        </View>
      ) : (
        <>
          <ScrollView style={styles.itemsList}>
            {items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                {item.produto_foto && (
                  <Image source={{ uri: item.produto_foto }} style={styles.itemImage} />
                )}
                <View style={styles.itemInfo}>
                  <Text style={styles.itemNome}>{item.produto_nome}</Text>
                  <Text style={styles.itemPreco}>R$ {item.produto_preco.toFixed(2)}</Text>
                  
                  <View style={styles.quantidadeControls}>
                    <TouchableOpacity 
                      style={styles.quantidadeButton}
                      onPress={() => updateQuantidade(item.id, item.quantidade - 1)}
                      disabled={item.quantidade <= 1}
                    >
                      <Ionicons name="remove" size={20} color={item.quantidade <= 1 ? "#9CA3AF" : "#202411"} />
                    </TouchableOpacity>
                    
                    <Text style={styles.quantidadeText}>{item.quantidade}</Text>
                    
                    <TouchableOpacity 
                      style={styles.quantidadeButton}
                      onPress={() => updateQuantidade(item.id, item.quantidade + 1)}
                    >
                      <Ionicons name="add" size={20} color="#202411" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.itemActions}>
                  <Text style={styles.subtotal}>R$ {item.subtotal.toFixed(2)}</Text>
                  <TouchableOpacity onPress={() => removeItem(item.id)}>
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>R$ {total.toFixed(2)}</Text>
            </View>

            <TouchableOpacity style={styles.finalizarButton} onPress={finalizarCompra}>
              <Text style={styles.finalizarButtonText}>Finalizar Compra</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  itemsList: {
    flex: 1,
    padding: 24,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  itemInfo: {
    flex: 1,
    paddingHorizontal: 12,
  },
  itemNome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  itemPreco: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  quantidadeControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantidadeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantidadeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  itemActions: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  subtotal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 8,
  },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10B981',
  },
  finalizarButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  finalizarButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
});
