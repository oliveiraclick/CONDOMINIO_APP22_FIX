import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Linking, Modal, TextInput, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Prestador {
  id: string;
  nome: string;
  telefone: string;
  whatsapp?: string;
  is_morador_condominio?: boolean;
  disponivel?: boolean;
  media_avaliacoes?: number;
  total_avaliacoes?: number;
}

interface Avaliacao {
  id: string;
  morador_nome: string;
  nota: number;
  comentario?: string;
  created_at: string;
}

interface Subcategoria {
  id: string;
  nome: string;
  descricao?: string;
  categoria_nome?: string;
}

export default function SubcategoriaPrestadoresScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { id } = params;
  
  const [subcategoria, setSubcategoria] = useState<Subcategoria | null>(null);
  const [prestadores, setPrestadores] = useState<Prestador[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState<{ [prestadorId: string]: Avaliacao[] }>({});
  const [podeAvaliar, setPodeAvaliar] = useState<{ [prestadorId: string]: boolean }>({});
  const [expandedPrestador, setExpandedPrestador] = useState<string | null>(null);
  const [avaliacaoModal, setAvaliacaoModal] = useState<{ visible: boolean; prestadorId: string | null }>({ visible: false, prestadorId: null });
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      const subResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias/${id}`);
      if (subResponse.ok) {
        const data = await subResponse.json();
        setSubcategoria(data);
      }

      const prestResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias/${id}/prestadores`);
      if (prestResponse.ok) {
        const data = await prestResponse.json();
        setPrestadores(data);
        
        for (const prestador of data) {
          await loadAvaliacoes(prestador.id);
          await checkPodeAvaliar(prestador.id, token!);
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

  const loadAvaliacoes = async (prestadorId: string) => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/avaliacoes/prestador/${prestadorId}`);
      if (response.ok) {
        const data = await response.json();
        setAvaliacoes(prev => ({ ...prev, [prestadorId]: data }));
        
        const mediaResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/avaliacoes/prestador/${prestadorId}/media`);
        if (mediaResponse.ok) {
          const mediaData = await mediaResponse.json();
          setPrestadores(prev => prev.map(p => 
            p.id === prestadorId 
              ? { ...p, media_avaliacoes: mediaData.media, total_avaliacoes: mediaData.total_avaliacoes }
              : p
          ));
        }
      }
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
    }
  };

  const checkPodeAvaliar = async (prestadorId: string, token: string) => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/avaliacoes/pode-avaliar/${prestadorId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setPodeAvaliar(prev => ({ ...prev, [prestadorId]: data.pode_avaliar }));
      }
    } catch (error) {
      console.error('Erro ao verificar elegibilidade:', error);
    }
  };

  const handleAvaliar = (prestadorId: string) => {
    setAvaliacaoModal({ visible: true, prestadorId });
    setNota(0);
    setComentario('');
  };

  const submitAvaliacao = async () => {
    if (nota === 0) {
      Alert.alert('Erro', 'Selecione uma nota de 1 a 5 estrelas');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/avaliacoes`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prestador_id: avaliacaoModal.prestadorId,
          nota,
          comentario: comentario.trim() || undefined,
        }),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Avaliação enviada!');
        setAvaliacaoModal({ visible: false, prestadorId: null });
        if (avaliacaoModal.prestadorId) {
          await loadAvaliacoes(avaliacaoModal.prestadorId);
          const token = await AsyncStorage.getItem('token');
          await checkPodeAvaliar(avaliacaoModal.prestadorId, token!);
        }
      } else {
        const error = await response.json();
        Alert.alert('Erro', error.detail || 'Não foi possível enviar');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao enviar avaliação');
    }
  };

  const renderStars = (rating: number, size: number = 16, interactive: boolean = false) => {
    return (
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            disabled={!interactive}
            onPress={() => interactive && setNota(star)}
          >
            <Ionicons
              name={star <= rating ? 'star' : 'star-outline'}
              size={size}
              color="#BEEE02"
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const handleWhatsAppContact = async (prestador: Prestador) => {
    try {
      const token = await AsyncStorage.getItem('token');
      await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/contact-log`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prestador_id: prestador.id, tipo: 'whatsapp' }),
      });
    } catch (error) {
      console.error('Erro ao registrar contato:', error);
    }

    const whatsappNumber = prestador.whatsapp || prestador.telefone;
    const cleanNumber = whatsappNumber.replace(/\D/g, '');
    const message = `Olá ${prestador.nome}, vi seu perfil no Service Condos e gostaria de solicitar um serviço.`;
    const url = `https://wa.me/55${cleanNumber}?text=${encodeURIComponent(message)}`;
    Linking.openURL(url);
  };

  if (!subcategoria) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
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
          <Text style={styles.headerTitle}>{subcategoria.nome}</Text>
          <Text style={styles.headerSubtitle}>{subcategoria.categoria_nome}</Text>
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
          <Text style={styles.sectionTitle}>Prestadores disponíveis</Text>
          
          {prestadores.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Ionicons name="people-outline" size={48} color="#D0E08B" />
              </View>
              <Text style={styles.emptyTitle}>Nenhum prestador disponível</Text>
              <Text style={styles.emptyText}>Não há prestadores aprovados no momento</Text>
            </View>
          ) : (
            prestadores.map((prestador) => (
              <View key={prestador.id} style={styles.providerCard}>
                <View style={styles.providerHeader}>
                  <View style={styles.providerAvatar}>
                    <Ionicons name="person" size={28} color="#202411" />
                  </View>
                  <View style={styles.providerInfo}>
                    <Text style={styles.providerName}>{prestador.nome}</Text>
                    {prestador.is_morador_condominio && (
                      <View style={styles.badge}>
                        <Ionicons name="home" size={12} color="#10b981" />
                        <Text style={styles.badgeText}>Morador do Condomínio</Text>
                      </View>
                    )}
                  </View>
                </View>

                {(prestador.total_avaliacoes ?? 0) > 0 && (
                  <View style={styles.ratingContainer}>
                    {renderStars(prestador.media_avaliacoes ?? 0, 16)}
                    <Text style={styles.ratingText}>
                      {prestador.media_avaliacoes?.toFixed(1)} ({prestador.total_avaliacoes} avaliações)
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.contactButton}
                  onPress={() => handleWhatsAppContact(prestador)}
                >
                  <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
                  <Text style={styles.contactButtonText}>Contatar via WhatsApp</Text>
                </TouchableOpacity>

                {podeAvaliar[prestador.id] && (
                  <TouchableOpacity
                    style={styles.rateButton}
                    onPress={() => handleAvaliar(prestador.id)}
                  >
                    <Ionicons name="star-outline" size={18} color="#BEEE02" />
                    <Text style={styles.rateButtonText}>Avaliar serviço</Text>
                  </TouchableOpacity>
                )}

                {(prestador.total_avaliacoes ?? 0) > 0 && (
                  <>
                    <TouchableOpacity
                      style={styles.reviewsToggle}
                      onPress={() => setExpandedPrestador(expandedPrestador === prestador.id ? null : prestador.id)}
                    >
                      <Text style={styles.reviewsToggleText}>
                        {expandedPrestador === prestador.id ? 'Ocultar avaliações' : `Ver ${prestador.total_avaliacoes} avaliações`}
                      </Text>
                      <Ionicons 
                        name={expandedPrestador === prestador.id ? 'chevron-up' : 'chevron-down'} 
                        size={18} 
                        color="#6B7280" 
                      />
                    </TouchableOpacity>

                    {expandedPrestador === prestador.id && (
                      <View style={styles.reviewsList}>
                        {avaliacoes[prestador.id]?.map((avaliacao) => (
                          <View key={avaliacao.id} style={styles.reviewCard}>
                            <View style={styles.reviewHeader}>
                              <Text style={styles.reviewAuthor}>{avaliacao.morador_nome}</Text>
                              {renderStars(avaliacao.nota, 14)}
                            </View>
                            {avaliacao.comentario && (
                              <Text style={styles.reviewComment}>{avaliacao.comentario}</Text>
                            )}
                            <Text style={styles.reviewDate}>
                              {new Date(avaliacao.created_at).toLocaleDateString('pt-BR')}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Modal
        visible={avaliacaoModal.visible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAvaliacaoModal({ visible: false, prestadorId: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Avaliar Prestador</Text>
              <TouchableOpacity onPress={() => setAvaliacaoModal({ visible: false, prestadorId: null })}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.modalLabel}>Sua avaliação:</Text>
              <View style={styles.starsSelector}>
                {renderStars(nota, 36, true)}
              </View>

              <Text style={styles.modalLabel}>Comentário (opcional):</Text>
              <TextInput
                style={styles.textArea}
                placeholder="Conte como foi sua experiência..."
                multiline
                numberOfLines={4}
                value={comentario}
                onChangeText={setComentario}
                textAlignVertical="top"
                placeholderTextColor="#9CA3AF"
              />

              <TouchableOpacity style={styles.submitButton} onPress={submitAvaliacao}>
                <Text style={styles.submitButtonText}>Enviar Avaliação</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  providerCard: {
    backgroundColor: '#F9FAFB', borderRadius: 16, padding: 20, marginBottom: 16,
    borderWidth: 1, borderColor: '#E5E7EB'
  },
  providerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  providerAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#D0E08B', alignItems: 'center', justifyContent: 'center',
    marginRight: 16
  },
  providerInfo: { flex: 1 },
  providerName: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#D1FAE5', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, alignSelf: 'flex-start'
  },
  badgeText: { fontSize: 12, fontWeight: '600', color: '#065F46' },
  ratingContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  ratingText: { fontSize: 14, color: '#6B7280', marginLeft: 4 },
  contactButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#25D366', paddingVertical: 14, borderRadius: 12, marginBottom: 8
  },
  contactButtonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  rateButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#FFFFFF', paddingVertical: 12, borderRadius: 12,
    borderWidth: 2, borderColor: '#BEEE02', marginBottom: 12
  },
  rateButtonText: { fontSize: 14, fontWeight: '700', color: '#202411' },
  reviewsToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 8
  },
  reviewsToggleText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  reviewsList: { marginTop: 12, gap: 12 },
  reviewCard: {
    backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12,
    borderWidth: 1, borderColor: '#E5E7EB'
  },
  reviewHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8
  },
  reviewAuthor: { fontSize: 14, fontWeight: '600', color: '#202411' },
  reviewComment: { fontSize: 14, color: '#4B5563', marginBottom: 8, lineHeight: 20 },
  reviewDate: { fontSize: 12, color: '#9CA3AF' },
  emptyState: { alignItems: 'center', paddingVertical: 64 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280', textAlign: 'center', paddingHorizontal: 32 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end'
  },
  modalContent: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 24,
    borderTopRightRadius: 24, maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 24, borderBottomWidth: 1, borderBottomColor: '#E5E7EB'
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  modalBody: { padding: 24 },
  modalLabel: { fontSize: 16, fontWeight: '600', color: '#202411', marginBottom: 12 },
  starsSelector: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 16, marginBottom: 24 },
  textArea: {
    backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, padding: 16, fontSize: 16, color: '#202411',
    minHeight: 100, marginBottom: 24
  },
  submitButton: {
    backgroundColor: '#BEEE02', paddingVertical: 16,
    borderRadius: 12, alignItems: 'center'
  },
  submitButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
});
