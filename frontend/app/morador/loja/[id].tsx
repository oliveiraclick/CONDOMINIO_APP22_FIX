import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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

export default function CatalogoLojaScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params; // loja_id
  
  const [loja, setLoja] = useState<any>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [carrinho, setCarrinho] = useState<{[key: string]: number}>({});

  useEffect(() => {
    loadData();
    loadCarrinho();
  }, [id]);

  const loadData = async () => {
    try {
      // Load produtos
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos?loja_id=${id}`);
      if (response.ok) {
        const data = await response.json();
        setProdutos(data.filter((p: Produto) => p.disponivel));
        if (data.length > 0) {
          setLoja({ nome: data[0].loja_nome });
        }
      }
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    }
  };

  const loadCarrinho = async () => {
    try {
      const carrinhoData = await AsyncStorage.getItem(`carrinho_${id}`);
      if (carrinhoData) {
        setCarrinho(JSON.parse(carrinhoData));
      }
    } catch (error) {
      console.error('Erro ao carregar carrinho:', error);
    }
  };

  const saveCarrinho = async (newCarrinho: {[key: string]: number}) => {
    try {
      await AsyncStorage.setItem(`carrinho_${id}`, JSON.stringify(newCarrinho));
      setCarrinho(newCarrinho);
    } catch (error) {
      console.error('Erro ao salvar carrinho:', error);
    }
  };

  const addToCarrinho = (produtoId: string) => {
    const newCarrinho = { ...carrinho };
    newCarrinho[produtoId] = (newCarrinho[produtoId] || 0) + 1;
    saveCarrinho(newCarrinho);
  };

  const removeFromCarrinho = (produtoId: string) => {
    const newCarrinho = { ...carrinho };
    if (newCarrinho[produtoId] > 1) {
      newCarrinho[produtoId]--;
    } else {
      delete newCarrinho[produtoId];
    }
    saveCarrinho(newCarrinho);
  };

  const getTotalItens = () => {
    return Object.values(carrinho).reduce((sum, qty) => sum + qty, 0);
  };

  const getTotalPrice = () => {
    let total = 0;
    Object.entries(carrinho).forEach(([produtoId, qty]) => {
      const produto = produtos.find(p => p.id === produtoId);
      if (produto) {
        total += produto.preco * qty;
      }
    });
    return total;
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const totalItens = getTotalItens();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Ionicons name="restaurant" size={24} color="#f59e0b" />
          <Text style={styles.headerTitle}>{loja?.nome || 'Carregando...'}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {produtos.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="fast-food-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>Nenhum produto disponível</Text>
            <Text style={styles.emptyText}>Esta loja ainda não tem produtos cadastrados</Text>
          </View>
        ) : (
          produtos.map((produto) => (
            <View key={produto.id} style={styles.produtoCard}>
              {produto.fotos.length > 0 && (
                <Image source={{ uri: produto.fotos[0] }} style={styles.produtoImage} />
              )}
              
              <View style={styles.produtoInfo}>
                <Text style={styles.produtoNome}>{produto.nome}</Text>
                <Text style={styles.produtoDescricao} numberOfLines={2}>
                  {produto.descricao}
                </Text>
                {produto.tempo_preparo && (
                  <View style={styles.tempoContainer}>
                    <Ionicons name="time-outline" size={14} color="#9ca3af" />
                    <Text style={styles.tempoText}>{produto.tempo_preparo}</Text>
                  </View>
                )}
                
                <View style={styles.priceRow}>
                  <Text style={styles.produtoPreco}>R$ {produto.preco.toFixed(2)}</Text>
                  
                  {carrinho[produto.id] ? (
                    <View style={styles.quantityControl}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => removeFromCarrinho(produto.id)}
                      >
                        <Ionicons name="remove" size={20} color="#fff" />
                      </TouchableOpacity>
                      <Text style={styles.quantityText}>{carrinho[produto.id]}</Text>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => addToCarrinho(produto.id)}
                      >
                        <Ionicons name="add" size={20} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => addToCarrinho(produto.id)}
                    >
                      <Ionicons name="add" size={20} color="#fff" />
                      <Text style={styles.addButtonText}>Adicionar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Carrinho Flutuante */}
      {totalItens > 0 && (
        <View style={styles.carrinhoFloat}>
          <View style={styles.carrinhoInfo}>
            <View style={styles.carrinhoItens}>
              <Ionicons name="cart" size={24} color="#fff" />
              <Text style={styles.carrinhoItensText}>{totalItens} {totalItens === 1 ? 'item' : 'itens'}</Text>
            </View>
            <Text style={styles.carrinhoTotal}>R$ {getTotalPrice().toFixed(2)}</Text>
          </View>
          <TouchableOpacity
            style={styles.verCarrinhoButton}
            onPress={() => router.push(`/morador/carrinho/${id}` as any)}
          >
            <Text style={styles.verCarrinhoText}>Ver Carrinho</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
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
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#202411',
  },
  content: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#202411',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  produtoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  produtoImage: {
    width: '100%',
    height: 180,
  },
  produtoInfo: {
    padding: 16,
  },
  produtoNome: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#202411',
    marginBottom: 6,
  },
  produtoDescricao: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
    lineHeight: 20,
  },
  tempoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  tempoText: {
    fontSize: 13,
    color: '#9ca3af',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  produtoPreco: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10b981',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f59e0b',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#f59e0b',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    minWidth: 24,
    textAlign: 'center',
  },
  carrinhoFloat: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: '#BEEE02',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  carrinhoInfo: {
    flex: 1,
  },
  carrinhoItens: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  carrinhoItensText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  carrinhoTotal: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  verCarrinhoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  verCarrinhoText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
});