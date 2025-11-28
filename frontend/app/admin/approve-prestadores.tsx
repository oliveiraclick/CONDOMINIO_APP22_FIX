import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Modal, TextInput, Image, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Prestador {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  cnpj: string;
  category_ids: string[];
  documentos: string[];
  created_at: string;
}

export default function ApprovePrestadoresScreen() {
  const router = useRouter();
  const [prestadores, setPrestadores] = useState<Prestador[]>([]);
  const [selectedPrestador, setSelectedPrestador] = useState<Prestador | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<string>('');
  const [rejectReason, setRejectReason] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPendingPrestadores();
  }, []);

  const loadPendingPrestadores = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/pending`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPrestadores(data);
      }
    } catch (error) {
      console.error('Erro ao carregar prestadores pendentes:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPendingPrestadores();
    setRefreshing(false);
  };

  const handleApprove = async (prestadorId: string) => {
    Alert.alert(
      'Confirmar Aprovação',
      'Deseja aprovar este prestador?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aprovar',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/${prestadorId}/approve`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Prestador aprovado!');
                setShowDetailsModal(false);
                loadPendingPrestadores();
              } else {
                Alert.alert('Erro', 'Erro ao aprovar');
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao conectar');
            }
          },
        },
      ]
    );
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      Alert.alert('Atenção', 'Informe o motivo da rejeição');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/${selectedPrestador?.id}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: rejectReason }),
      });

      if (response.ok) {
        Alert.alert('Sucesso', 'Prestador rejeitado');
        setShowRejectModal(false);
        setShowDetailsModal(false);
        setRejectReason('');
        loadPendingPrestadores();
      } else {
        Alert.alert('Erro', 'Erro ao rejeitar');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao conectar');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aprovar Prestadores</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />
        }
        showsVerticalScrollIndicator={false}
      >
        {prestadores.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="checkmark-done-outline" size={48} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Tudo em dia!</Text>
            <Text style={styles.emptyText}>Não há prestadores pendentes de aprovação</Text>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{prestadores.length} {prestadores.length === 1 ? 'pendente' : 'pendentes'}</Text>
            
            {prestadores.map((prestador) => (
              <View key={prestador.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={24} color="#202411" />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardName}>{prestador.nome}</Text>
                    <Text style={styles.cardEmail}>{prestador.email}</Text>
                  </View>
                  <View style={styles.pendingBadge}>
                    <Ionicons name="time-outline" size={14} color="#F59E0B" />
                  </View>
                </View>

                <View style={styles.cardMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="call-outline" size={14} color="#6B7280" />
                    <Text style={styles.metaText}>{prestador.telefone}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="document-text-outline" size={14} color="#6B7280" />
                    <Text style={styles.metaText}>{prestador.cnpj}</Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.detailsButton}
                    onPress={() => {
                      setSelectedPrestador(prestador);
                      setShowDetailsModal(true);
                    }}
                  >
                    <Text style={styles.detailsButtonText}>Ver Detalhes</Text>
                  </TouchableOpacity>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={styles.rejectButton}
                      onPress={() => {
                        setSelectedPrestador(prestador);
                        setShowRejectModal(true);
                      }}
                    >
                      <Ionicons name="close" size={20} color="#EF4444" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.approveButton}
                      onPress={() => handleApprove(prestador.id)}
                    >
                      <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Details Modal */}
      <Modal visible={showDetailsModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Detalhes do Prestador</Text>
              <TouchableOpacity onPress={() => setShowDetailsModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {selectedPrestador && (
                <>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Nome:</Text>
                    <Text style={styles.detailValue}>{selectedPrestador.nome}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Email:</Text>
                    <Text style={styles.detailValue}>{selectedPrestador.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Telefone:</Text>
                    <Text style={styles.detailValue}>{selectedPrestador.telefone}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>CNPJ/CPF:</Text>
                    <Text style={styles.detailValue}>{selectedPrestador.cnpj}</Text>
                  </View>

                  <Text style={styles.documentsTitle}>Documentos ({selectedPrestador.documentos.length})</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.documentsScroll}>
                    {selectedPrestador.documentos.map((doc, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.documentThumb}
                        onPress={() => {
                          setSelectedDocument(doc);
                          setShowDocumentModal(true);
                        }}
                      >
                        <Image source={{ uri: doc }} style={styles.thumbImage} />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalRejectButton}
                onPress={() => {
                  setShowDetailsModal(false);
                  setTimeout(() => setShowRejectModal(true), 300);
                }}
              >
                <Text style={styles.modalRejectText}>Rejeitar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalApproveButton}
                onPress={() => selectedPrestador && handleApprove(selectedPrestador.id)}
              >
                <Text style={styles.modalApproveText}>Aprovar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reject Modal */}
      <Modal visible={showRejectModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Motivo da Rejeição</Text>
              <TouchableOpacity onPress={() => setShowRejectModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <TextInput
                style={styles.textArea}
                placeholder="Descreva o motivo..."
                value={rejectReason}
                onChangeText={setRejectReason}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowRejectModal(false)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmRejectButton} onPress={handleReject}>
                <Text style={styles.confirmRejectText}>Rejeitar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Document Modal */}
      <Modal visible={showDocumentModal} animationType="fade" transparent={true}>
        <View style={styles.documentModalOverlay}>
          <TouchableOpacity
            style={styles.closeDocButton}
            onPress={() => setShowDocumentModal(false)}
          >
            <Ionicons name="close-circle" size={40} color="#FFFFFF" />
          </TouchableOpacity>
          <Image source={{ uri: selectedDocument }} style={styles.fullImage} resizeMode="contain" />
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
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  content: { flex: 1 },
  section: { padding: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#6B7280', marginBottom: 16 },
  card: { backgroundColor: '#F9FAFB', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#D0E08B', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 4 },
  cardEmail: { fontSize: 14, color: '#6B7280' },
  pendingBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
  cardMeta: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, color: '#6B7280' },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailsButton: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, marginRight: 12, borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center' },
  detailsButtonText: { fontSize: 14, fontWeight: '600', color: '#202411' },
  actionButtons: { flexDirection: 'row', gap: 8 },
  rejectButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  approveButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#10B981', alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24, marginTop: 100 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  modalBody: { padding: 24 },
  detailRow: { marginBottom: 16 },
  detailLabel: { fontSize: 14, fontWeight: '600', color: '#6B7280', marginBottom: 4 },
  detailValue: { fontSize: 16, color: '#202411' },
  documentsTitle: { fontSize: 16, fontWeight: '700', color: '#202411', marginTop: 8, marginBottom: 12 },
  documentsScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  documentThumb: { width: 100, height: 100, borderRadius: 12, marginRight: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#E5E7EB' },
  thumbImage: { width: '100%', height: '100%' },
  modalActions: { flexDirection: 'row', padding: 24, gap: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  modalRejectButton: { flex: 1, backgroundColor: '#FEE2E2', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalRejectText: { fontSize: 16, fontWeight: '700', color: '#EF4444' },
  modalApproveButton: { flex: 1, backgroundColor: '#BEEE02', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  modalApproveText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  textArea: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, padding: 16, fontSize: 16, color: '#202411', minHeight: 120 },
  cancelButton: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cancelButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  confirmRejectButton: { flex: 1, backgroundColor: '#EF4444', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmRejectText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  documentModalOverlay: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  closeDocButton: { position: 'absolute', top: 60, right: 24, zIndex: 10 },
  fullImage: { width: '100%', height: '100%' },
});
