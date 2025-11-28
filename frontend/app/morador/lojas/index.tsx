import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Loja {
  id: string;
  nome: string;
  descricao: string;
  logo?: string;
  banner?: string;
  categoria_loja?: string;
  prestador_nome: string;
  is_morador_condominio: boolean;
}

export default function LojasIndexScreen() {
  const router = useRouter();
  const [lojas, setLojas] = useState<Loja[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadLojas();
  }, []);

  const loadLojas = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/lojas`);
      if (response.ok) {
        const data = await response.json();
        setLojas(data);
      }
    } catch (error) {
      console.error('Erro ao carregar lojas:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLojas();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lojas</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        style={styles.content} 
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingState}>
            <Text style={styles.loadingText}>Carregando...</Text>
          </View>
        ) : lojas.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="storefront-outline" size={48} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhuma loja disponível</Text>
            <Text style={styles.emptyText}>Ainda não há lojas cadastradas</Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Todas as lojas</Text>
            
            {lojas.map((loja) => (
              <TouchableOpacity 
                key={loja.id} 
                style={styles.lojaCard} 
                onPress={() => router.push(`/morador/lojas/${loja.id}` as any)}
                activeOpacity={0.7}
              >
                {loja.banner ? (
                  <Image source={{ uri: loja.banner }} style={styles.lojaBanner} />
                ) : (
                  <View style={[styles.lojaBanner, styles.placeholderBanner]}>
                    <Ionicons name="storefront" size={32} color="#9CA3AF" />
                  </View>
                )}
                
                <View style={styles.lojaContent}>
                  {loja.logo && (
                    <Image source={{ uri: loja.logo }} style={styles.lojaLogo} />
                  )}
                  
                  <View style={styles.lojaInfo}>
                    <View style={styles.lojaHeader}>
                      <Text style={styles.lojaNome}>{loja.nome}</Text>
                      {loja.is_morador_condominio && (
                        <View style={styles.badge}>
                          <Ionicons name="home" size={12} color="#10B981" />
                          <Text style={styles.badgeText}>Morador</Text>
                        </View>
                      )}
                    </View>
                    
                    <Text style={styles.lojaDescricao} numberOfLines={2}>
                      {loja.descricao}
                    </Text>
                    
                    {loja.categoria_loja && (
                      <View style={styles.categoriaTag}>
                        <Ionicons name="pricetag-outline" size={12} color="#6B7280" />
                        <Text style={styles.categoriaText}>{loja.categoria_loja}</Text>
                      </View>
                    )}
                  </View>
                </View>
                
                <View style={styles.lojaFooter}>
                  <Text style={styles.verCatalogoText}>Ver Catálogo</Text>
                  <Ionicons name="arrow-forward" size={20} color="#BEEE02" />
                </View>
              </TouchableOpacity>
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
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 16,
  },
  lojaCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  lojaBanner: {
    width: '100%',
    height: 120,
    backgroundColor: '#E5E7EB',
  },
  placeholderBanner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lojaContent: {
    padding: 16,
    paddingTop: 12,
  },
  lojaLogo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignSelf: 'center',
    marginTop: -40,
    marginBottom: 12,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  lojaInfo: {},
  lojaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  lojaNome: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065F46',
  },
  lojaDescricao: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 20,
  },
  categoriaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  categoriaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  lojaFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  verCatalogoText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  loadingState: {
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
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
    textAlign: 'center',
  },
});
