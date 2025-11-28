import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Oferta {
  id: string;
  titulo: string;
  preco?: number;
  tempo_estimado: string;
  tipo: 'servico' | 'produto';
  ativo: boolean;
}

export default function OfertasListScreen() {
  const router = useRouter();
  const [ofertas, setOfertas] = useState<Oferta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOfertas();
  }, []);

  const loadOfertas = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setOfertas(data);
      }
    } catch (error) {
      console.error('Erro ao carregar ofertas:', error);
      Alert.alert('Erro', 'Não foi possível carregar as ofertas');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (ofertaId: string) => {
    router.push(`/prestador/oferta-form?id=${ofertaId}`);
  };

  const handleToggle = async (ofertaId: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos/${ofertaId}/toggle-ativo`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        await loadOfertas();
        Alert.alert('Sucesso', 'Status atualizado');
      }
    } catch (error) {
      console.error('Erro ao toggle:', error);
      Alert.alert('Erro', 'Não foi possível atualizar');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.title}>Todas as Ofertas</Text>
        <TouchableOpacity onPress={() => router.push('/prestador/oferta-form')} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>Carregando...</Text>
          </View>
        ) : ofertas.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="construct-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhuma oferta cadastrada</Text>
            <Text style={styles.emptyStateHint}>Adicione suas primeiras ofertas</Text>
            <TouchableOpacity 
              style={styles.emptyStateButton}
              onPress={() => router.push('/prestador/oferta-form')}
            >
              <Text style={styles.emptyStateButtonText}>Adicionar Oferta</Text>
            </TouchableOpacity>
          </View>
        ) : (
          ofertas.map((oferta) => (
            <View key={oferta.id} style={[styles.card, !oferta.ativo && styles.cardInactive]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle}>{oferta.titulo}</Text>
                  <Text style={styles.cardType}>
                    {oferta.tipo === 'servico' ? '🔧 Serviço' : '🛍️ Produto'}
                  </Text>
                </View>
                {!oferta.ativo && (
                  <View style={styles.inactiveBadge}>
                    <Text style={styles.inactiveBadgeText}>Desativado</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.cardDetails}>
                {oferta.preco && (
                  <Text style={styles.cardPrice}>R$ {oferta.preco.toFixed(2)}</Text>
                )}
                <Text style={styles.cardTime}>{oferta.tempo_estimado}</Text>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.editButton]}
                  onPress={() => handleEdit(oferta.id)}
                >
                  <Ionicons name="create-outline" size={18} color="#202411" />
                  <Text style={styles.actionButtonText}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.toggleButton]}
                  onPress={() => handleToggle(oferta.id)}
                >
                  <Ionicons 
                    name={oferta.ativo ? 'eye-off-outline' : 'eye-outline'} 
                    size={18} 
                    color="#202411" 
                  />
                  <Text style={styles.actionButtonText}>
                    {oferta.ativo ? 'Desativar' : 'Ativar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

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
  addButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  card: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardInactive: {
    opacity: 0.6,
    backgroundColor: '#F3F4F6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  cardType: {
    fontSize: 12,
    color: '#6B7280',
  },
  inactiveBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  inactiveBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#EF4444',
  },
  cardDetails: {
    marginBottom: 16,
  },
  cardPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  cardTime: {
    fontSize: 13,
    color: '#6B7280',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  editButton: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  toggleButton: {
    backgroundColor: '#FFFFFF',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#202411',
  },
});
