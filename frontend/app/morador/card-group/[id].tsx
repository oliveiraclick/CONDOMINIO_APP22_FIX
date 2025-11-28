import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Subcategoria {
  id: string;
  nome: string;
  descricao?: string;
  categoria_id: string;
  categoria_nome?: string;
  ativo: boolean;
}

interface CardGroup {
  id: string;
  nome: string;
  descricao: string;
  icone: string;
  cor: string;
  category_ids: string[];
}

export default function SubcategoriasListScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  
  const [cardGroup, setCardGroup] = useState<CardGroup | null>(null);
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const cgResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/card-groups/${id}`);
      if (cgResponse.ok) {
        const data = await cgResponse.json();
        setCardGroup(data);
        
        if (data.category_ids && data.category_ids.length > 0) {
          const allSubcategorias = [];
          for (const categoryId of data.category_ids) {
            const subResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias?categoria_id=${categoryId}`);
            if (subResponse.ok) {
              const subs = await subResponse.json();
              allSubcategorias.push(...subs);
            }
          }
          setSubcategorias(allSubcategorias);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSubcategoriaClick = (subcategoriaId: string) => {
    router.push(`/morador/subcategoria/${subcategoriaId}`);
  };

  if (!cardGroup) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Carregando...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{cardGroup.nome}</Text>
          <Text style={styles.headerSubtitle}>{cardGroup.descricao}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Escolha um serviço</Text>
          
          {subcategorias.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="folder-open-outline" size={48} color="#D0E08B" />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma subcategoria disponível</Text>
              <Text style={styles.emptyText}>Não há subcategorias cadastradas</Text>
            </View>
          ) : (
            <View style={styles.categoryList}>
              {subcategorias.map((subcategoria) => (
                <TouchableOpacity
                  key={subcategoria.id}
                  style={styles.categoryCard}
                  onPress={() => handleSubcategoriaClick(subcategoria.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.categoryIcon}>
                    <Ionicons name="construct-outline" size={24} color="#202411" />
                  </View>
                  <View style={styles.categoryContent}>
                    <Text style={styles.categoryTitle}>{subcategoria.nome}</Text>
                    {subcategoria.descricao && (
                      <Text style={styles.categoryDescription} numberOfLines={2}>
                        {subcategoria.descricao}
                      </Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20,
    backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB'
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, marginLeft: 12 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  headerSubtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  content: { flex: 1 },
  section: { padding: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 16 },
  categoryList: { gap: 12 },
  categoryCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#E5E7EB'
  },
  categoryIcon: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: '#D0E08B', alignItems: 'center', justifyContent: 'center',
    marginRight: 16
  },
  categoryContent: { flex: 1 },
  categoryTitle: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 4 },
  categoryDescription: { fontSize: 14, color: '#6B7280', lineHeight: 20 },
  emptyState: { alignItems: 'center', paddingVertical: 64 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280', textAlign: 'center', paddingHorizontal: 32 },
});
