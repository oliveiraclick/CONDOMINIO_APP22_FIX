import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCarrinho } from '../../../contexts/CarrinhoContext';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Loja {
  id: string;
  nome: string;
  descricao: string;
  logo?: string;
  banner?: string;
  telefone?: string;
  horario_funcionamento?: string;
  prestador_nome: string;
  is_morador_condominio: boolean;
}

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

export default function LojaDetalhesScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  const carrinho = useCarrinho();
  
  const [loja, setLoja] = useState<Loja | null>(null);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const lojaResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/lojas/${id}`);
      if (lojaResponse.ok) {
        const lojaData = await lojaResponse.json();
        setLoja(lojaData);
      }

      const produtosResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/lojas/${id}/produtos`);
      if (produtosResponse.ok) {
        const produtosData = await produtosResponse.json();
        setProdutos(produtosData);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdicionarAoCarrinho = (produto: Produto) => {
    if (!loja) return;

    const lojaAtualCarrinho = carrinho.getLojaId();
    if (lojaAtualCarrinho && lojaAtualCarrinho !== loja.id) {
      Alert.alert(
        'Carrinho de outra loja',
        'Você já tem itens de outra loja. Deseja limpar o carrinho?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Sim, limpar',
            onPress: () => {
              carrinho.limparCarrinho();
              carrinho.adicionarItem({
                produto_id: produto.id,
                nome: produto.nome,
                preco: produto.preco,
                foto: produto.fotos[0],
                loja_id: loja.id,
                loja_nome: loja.nome,
              });
              Alert.alert('Sucesso', 'Produto adicionado!');
            },
          },
        ]
      );
    } else {
      carrinho.adicionarItem({
        produto_id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        foto: produto.fotos[0],
        loja_id: loja.id,
        loja_nome: loja.nome,
      });
      Alert.alert('Sucesso', 'Produto adicionado ao carrinho!');
    }
  };

  const totalItens = carrinho.items.length;

  if (loading || !loja) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/morador/carrinho' as any)} style={styles.cartButton}>
          <Ionicons name="cart-outline" size={24} color="#202411" />
          {totalItens > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalItens}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Banner & Logo */}
        <View style={styles.bannerContainer}>
          {loja.banner ? (
            <Image source={{ uri: loja.banner }} style={styles.banner} />
          ) : (
            <View style={[styles.banner, styles.placeholderBanner]}>
              <Ionicons name="storefront" size={48} color="#9CA3AF" />
            </View>
          )}
          {loja.logo && <Image source={{ uri: loja.logo }} style={styles.logo} />}
        </View>

        {/* Store Info */}
        <View style={styles.storeInfo}>
          <View style={styles.storeHeader}>
            <Text style={styles.storeName}>{loja.nome}</Text>
            {loja.is_morador_condominio && (
              <View style={styles.moradorBadge}>
                <Ionicons name="home" size={12} color="#10B981" />
                <Text style={styles.moradorBadgeText}>Morador</Text>
              </View>
            )}
          </View>
          <Text style={styles.storeDescription}>{loja.descricao}</Text>
          
          {loja.horario_funcionamento && (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={16} color="#6B7280" />
              <Text style={styles.infoText}>{loja.horario_funcionamento}</Text>
            </View>
          )}
          {loja.telefone && (
            <View style={styles.infoRow}>
              <Ionicons name="call-outline" size={16} color="#6B7280" />
              <Text style={styles.infoText}>{loja.telefone}</Text>
            </View>
          )}
        </View>

        {/* Products */}
        <View style={styles.productsSection}>
          <Text style={styles.sectionTitle}>Produtos ({produtos.length})</Text>
          
          {produtos.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="pricetags-outline" size={48} color="#D0E08B" />
              </View>
              <Text style={styles.emptyTitle}>Nenhum produto</Text>
              <Text style={styles.emptyText}>Esta loja ainda não tem produtos</Text>
            </View>
          ) : (
            produtos.map((produto) => (
              <View key={produto.id} style={styles.productCard}>
                <View style={styles.productContent}>
                  {produto.fotos.length > 0 ? (
                    <Image source={{ uri: produto.fotos[0] }} style={styles.productImage} />
                  ) : (
                    <View style={[styles.productImage, styles.placeholderImage]}>
                      <Ionicons name="image-outline" size={32} color="#9CA3AF" />
                    </View>
                  )}
                  
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{produto.nome}</Text>
                    {produto.descricao && (
                      <Text style={styles.productDescription} numberOfLines={2}>
                        {produto.descricao}
                      </Text>
                    )}
                    <View style={styles.productFooter}>
                      <Text style={styles.productPrice}>R$ {produto.preco.toFixed(2)}</Text>
                      {produto.tempo_preparo && (
                        <View style={styles.prepTime}>
                          <Ionicons name="time-outline" size={12} color="#6B7280" />
                          <Text style={styles.prepTimeText}>{produto.tempo_preparo}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.addButton, !produto.disponivel && styles.addButtonDisabled]}
                  onPress={() => handleAdicionarAoCarrinho(produto)}
                  disabled={!produto.disponivel}
                >
                  <Ionicons name="add" size={24} color={produto.disponivel ? "#202411" : "#9CA3AF"} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Cart Bottom Bar */}
      {totalItens > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.cartInfo}>
            <Ionicons name="cart" size={20} color="#202411" />
            <Text style={styles.cartText}>{totalItens} {totalItens === 1 ? 'item' : 'itens'}</Text>
          </View>
          <TouchableOpacity
            style={styles.viewCartButton}
            onPress={() => router.push('/morador/carrinho' as any)}
          >
            <Text style={styles.viewCartButtonText}>Ver Carrinho</Text>
            <Ionicons name="arrow-forward" size={20} color="#202411" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 60, paddingBottom: 16,
    backgroundColor: '#FFFFFF', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10
  },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  cartButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  badge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#BEEE02', width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '700', color: '#202411' },
  content: { flex: 1 },
  bannerContainer: { position: 'relative' },
  banner: { width: '100%', height: 160, backgroundColor: '#E5E7EB' },
  placeholderBanner: { alignItems: 'center', justifyContent: 'center' },
  logo: { width: 80, height: 80, borderRadius: 40, position: 'absolute', bottom: -40, left: 24, borderWidth: 4, borderColor: '#FFFFFF' },
  storeInfo: { padding: 24, paddingTop: loja => loja?.logo ? 48 : 24 },
  storeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  storeName: { fontSize: 24, fontWeight: '700', color: '#202411' },
  moradorBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  moradorBadgeText: { fontSize: 10, fontWeight: '700', color: '#065F46' },
  storeDescription: { fontSize: 14, color: '#6B7280', marginBottom: 16, lineHeight: 20 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  infoText: { fontSize: 14, color: '#4B5563' },
  productsSection: { padding: 24, paddingTop: 0 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 16 },
  productCard: { flexDirection: 'row', backgroundColor: '#F9FAFB', borderRadius: 16, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  productContent: { flex: 1, flexDirection: 'row', gap: 12 },
  productImage: { width: 80, height: 80, borderRadius: 12, backgroundColor: '#E5E7EB' },
  placeholderImage: { alignItems: 'center', justifyContent: 'center' },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 4 },
  productDescription: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 18, fontWeight: '700', color: '#BEEE02' },
  prepTime: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  prepTimeText: { fontSize: 12, color: '#6B7280' },
  addButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#BEEE02', alignItems: 'center', justifyContent: 'center' },
  addButtonDisabled: { backgroundColor: '#E5E7EB' },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280' },
  bottomBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, paddingBottom: 32, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  cartInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cartText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  viewCartButton: { flexDirection: 'row', backgroundColor: '#BEEE02', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, alignItems: 'center', gap: 8 },
  viewCartButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: '#6B7280' },
});
