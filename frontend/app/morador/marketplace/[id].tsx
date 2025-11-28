import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, Alert, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');

interface MarketplaceItem {
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  categoria: string;
  condicao: string;
  fotos: string[];
  status: string;
  vendedor_id: string;
  vendedor_nome: string;
  vendedor_unidade: string;
  created_at: string;
}

export default function MarketplaceItemDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  const [item, setItem] = useState<MarketplaceItem | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  useEffect(() => {
    loadItem();
    loadCurrentUser();
  }, []);

  const loadCurrentUser = async () => {
    const userStr = await AsyncStorage.getItem('user');
    if (userStr) {
      setCurrentUser(JSON.parse(userStr));
    }
  };

  const loadItem = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/marketplace/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setItem(data);
      }
    } catch (error) {
      console.error('Erro ao carregar item:', error);
    }
  };

  const handleExcluir = async () => {
    Alert.alert(
      'Confirmar Exclusão',
      'Tem certeza que deseja excluir este anúncio?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/marketplace/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Anúncio excluído!');
                router.replace('/morador/marketplace' as any);
              } else {
                Alert.alert('Erro', 'Não foi possível excluir');
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao conectar com servidor');
            }
          },
        },
      ]
    );
  };

  if (!item) {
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

  const isOwner = currentUser?.id === item.vendedor_id || currentUser?._id === item.vendedor_id;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        {isOwner && (
          <TouchableOpacity onPress={handleExcluir} style={styles.deleteButton}>
            <Ionicons name="trash-outline" size={22} color="#EF4444" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Photo Gallery */}
        {item.fotos.length > 0 ? (
          <View style={styles.galleryContainer}>
            <Image source={{ uri: item.fotos[currentPhotoIndex] }} style={styles.mainPhoto} />
            {item.fotos.length > 1 && (
              <View style={styles.photoIndicators}>
                {item.fotos.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.indicator,
                      index === currentPhotoIndex && styles.indicatorActive,
                    ]}
                  />
                ))}
              </View>
            )}
            {item.fotos.length > 1 && (
              <View style={styles.photoNav}>
                <TouchableOpacity
                  style={styles.navButton}
                  onPress={() => setCurrentPhotoIndex(Math.max(0, currentPhotoIndex - 1))}
                  disabled={currentPhotoIndex === 0}
                >
                  <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.navButton}
                  onPress={() =>
                    setCurrentPhotoIndex(Math.min(item.fotos.length - 1, currentPhotoIndex + 1))
                  }
                  disabled={currentPhotoIndex === item.fotos.length - 1}
                >
                  <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.mainPhoto, styles.placeholderPhoto]}>
            <Ionicons name="image-outline" size={64} color="#9CA3AF" />
          </View>
        )}

        {/* Content */}
        <View style={styles.infoContainer}>
          {/* Price & Status */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>R$ {item.preco.toFixed(2)}</Text>
            {item.status === 'reservado' && (
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Reservado</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{item.titulo}</Text>

          {/* Meta Info */}
          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Ionicons name="pricetag-outline" size={16} color="#6B7280" />
              <Text style={styles.metaText}>{item.categoria}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="star-outline" size={16} color="#6B7280" />
              <Text style={styles.metaText}>{item.condicao}</Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descrição</Text>
            <Text style={styles.description}>{item.descricao}</Text>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Seller Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vendedor</Text>
            <View style={styles.sellerCard}>
              <View style={styles.sellerIcon}>
                <Ionicons name="person" size={24} color="#202411" />
              </View>
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{item.vendedor_nome}</Text>
                <View style={styles.sellerLocation}>
                  <Ionicons name="home-outline" size={14} color="#6B7280" />
                  <Text style={styles.sellerUnit}>{item.vendedor_unidade}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      {!isOwner && item.status === 'disponivel' && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.contactButton}>
            <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
            <Text style={styles.contactButtonText}>Entrar em Contato</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  deleteButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  content: { flex: 1 },
  galleryContainer: { position: 'relative' },
  mainPhoto: { width: width, height: width * 0.8, backgroundColor: '#F3F4F6' },
  placeholderPhoto: { alignItems: 'center', justifyContent: 'center' },
  photoIndicators: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  indicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF50' },
  indicatorActive: { backgroundColor: '#BEEE02', width: 24 },
  photoNav: { position: 'absolute', top: '50%', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16 },
  navButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#00000080', alignItems: 'center', justifyContent: 'center' },
  infoContainer: { padding: 24 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  price: { fontSize: 32, fontWeight: '700', color: '#BEEE02' },
  statusBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '700', color: '#92400E' },
  title: { fontSize: 24, fontWeight: '700', color: '#202411', marginBottom: 16 },
  metaContainer: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 14, color: '#6B7280' },
  divider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 24 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 12 },
  description: { fontSize: 16, color: '#4B5563', lineHeight: 24 },
  sellerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  sellerIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#D0E08B', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  sellerInfo: { flex: 1 },
  sellerName: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 4 },
  sellerLocation: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sellerUnit: { fontSize: 14, color: '#6B7280' },
  bottomBar: { padding: 24, paddingBottom: 32, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  contactButton: { flexDirection: 'row', backgroundColor: '#BEEE02', borderRadius: 12, padding: 18, alignItems: 'center', justifyContent: 'center', gap: 8 },
  contactButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: '#6B7280' },
});
