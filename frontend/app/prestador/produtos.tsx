import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Image, Alert, Modal, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIAS = ['Alimentação', 'Bebidas', 'Padaria', 'Confeitaria', 'Hortifruti', 'Açougue', 'Outros'];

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

export default function ProdutosScreen() {
  const router = useRouter();
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduto, setEditingProduto] = useState<Produto | null>(null);
  
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [preco, setPreco] = useState('');
  const [categoria, setCategoria] = useState('');
  const [fotos, setFotos] = useState<string[]>([]);
  const [tempoPreparo, setTempoPreparo] = useState('');

  useEffect(() => {
    loadProdutos();
  }, []);

  const loadProdutos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/meus-produtos`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setProdutos(data);
      }
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProdutos();
    setRefreshing(false);
  };

  const pickImage = async () => {
    if (fotos.length >= 3) {
      Alert.alert('Limite atingido', 'Máximo de 3 fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setFotos([...fotos, base64Image]);
    }
  };

  const removeFoto = (index: number) => {
    setFotos(fotos.filter((_, i) => i !== index));
  };

  const openCreateModal = () => {
    setEditingProduto(null);
    setNome('');
    setDescricao('');
    setPreco('');
    setCategoria('');
    setFotos([]);
    setTempoPreparo('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!nome.trim() || !preco.trim() || !categoria || fotos.length === 0) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios e adicione pelo menos uma foto');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const produtoData = {
        nome: nome.trim(),
        descricao: descricao.trim(),
        preco: parseFloat(preco),
        categoria,
        fotos,
        tempo_preparo: tempoPreparo || undefined,
      };

      const url = editingProduto
        ? `${EXPO_PUBLIC_BACKEND_URL}/api/produtos/${editingProduto.id}`
        : `${EXPO_PUBLIC_BACKEND_URL}/api/produtos`;

      const response = await fetch(url, {
        method: editingProduto ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(produtoData),
      });

      if (response.ok) {
        Alert.alert('Sucesso', editingProduto ? 'Produto atualizado!' : 'Produto criado!');
        setShowModal(false);
        await loadProdutos();
      } else {
        Alert.alert('Erro', 'Erro ao salvar produto');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao conectar');
    }
  };

  const handleDelete = (produto: Produto) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Deseja excluir "${produto.nome}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos/${produto.id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Produto excluído!');
                await loadProdutos();
              } else {
                Alert.alert('Erro', 'Erro ao excluir');
              }
            } catch (error) {
              Alert.alert('Erro', 'Erro ao conectar');
            }
          },
        },
      ]
    );
  };

  const toggleDisponibilidade = async (produto: Produto) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/produtos/${produto.id}/toggle-disponibilidade`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        await loadProdutos();
      }
    } catch (error) {
      console.error('Erro ao alterar disponibilidade:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Produtos</Text>
        <TouchableOpacity onPress={openCreateModal} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />}
        showsVerticalScrollIndicator={false}
      >
        {produtos.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="pricetags-outline" size={48} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhum produto</Text>
            <Text style={styles.emptyText}>Adicione produtos ao seu catálogo</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={openCreateModal}>
              <Text style={styles.emptyButtonText}>Adicionar Produto</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{produtos.length} {produtos.length === 1 ? 'produto' : 'produtos'}</Text>
            
            {produtos.map((produto) => (
              <View key={produto.id} style={styles.produtoCard}>
                <View style={styles.produtoContent}>
                  {produto.fotos[0] ? (
                    <Image source={{ uri: produto.fotos[0] }} style={styles.produtoImage} />
                  ) : (
                    <View style={[styles.produtoImage, styles.placeholderImage]}>
                      <Ionicons name="image-outline" size={32} color="#9CA3AF" />
                    </View>
                  )}
                  
                  <View style={styles.produtoInfo}>
                    <Text style={styles.produtoNome}>{produto.nome}</Text>
                    <Text style={styles.produtoPreco}>R$ {produto.preco.toFixed(2)}</Text>
                    {produto.categoria && (
                      <View style={styles.categoriaTag}>
                        <Text style={styles.categoriaText}>{produto.categoria}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.produtoActions}>
                    <TouchableOpacity
                      style={styles.toggleButton}
                      onPress={() => toggleDisponibilidade(produto)}
                    >
                      <Ionicons
                        name={produto.disponivel ? "eye" : "eye-off"}
                        size={20}
                        color={produto.disponivel ? "#10B981" : "#6B7280"}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={() => {
                        setEditingProduto(produto);
                        setNome(produto.nome);
                        setDescricao(produto.descricao);
                        setPreco(produto.preco.toString());
                        setCategoria(produto.categoria);
                        setFotos(produto.fotos || []);
                        setTempoPreparo(produto.tempo_preparo || '');
                        setShowModal(true);
                      }}
                    >
                      <Ionicons name="create-outline" size={20} color="#3B82F6" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDelete(produto)}
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingProduto ? 'Editar' : 'Novo'} Produto</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Fotos */}
              <Text style={styles.inputLabel}>Fotos ({fotos.length}/3) *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScroll}>
                {fotos.map((foto, index) => (
                  <View key={index} style={styles.photoCard}>
                    <Image source={{ uri: foto }} style={styles.photo} />
                    <TouchableOpacity style={styles.removePhotoButton} onPress={() => removeFoto(index)}>
                      <Ionicons name="close-circle" size={24} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                {fotos.length < 3 && (
                  <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
                    <Ionicons name="camera-outline" size={32} color="#6B7280" />
                    <Text style={styles.addPhotoText}>Adicionar</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Nome *</Text>
                <TextInput
                  style={styles.input}
                  value={nome}
                  onChangeText={setNome}
                  placeholder="Nome do produto"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Preço *</Text>
                <View style={styles.priceInput}>
                  <Text style={styles.currency}>R$</Text>
                  <TextInput
                    style={styles.input}
                    value={preco}
                    onChangeText={setPreco}
                    placeholder="0,00"
                    keyboardType="decimal-pad"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Categoria *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
                  {CATEGORIAS.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, categoria === cat && styles.chipActive]}
                      onPress={() => setCategoria(cat)}
                    >
                      <Text style={[styles.chipText, categoria === cat && styles.chipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Descrição</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={descricao}
                  onChangeText={setDescricao}
                  placeholder="Descreva o produto..."
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tempo de Preparo</Text>
                <TextInput
                  style={styles.input}
                  value={tempoPreparo}
                  onChangeText={setTempoPreparo}
                  placeholder="Ex: 20-30 min"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>Salvar</Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  addButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#BEEE02', alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  section: { padding: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#6B7280', marginBottom: 16 },
  produtoCard: { backgroundColor: '#F9FAFB', borderRadius: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  produtoContent: { flexDirection: 'row', padding: 16, alignItems: 'center' },
  produtoImage: { width: 80, height: 80, borderRadius: 12, marginRight: 16 },
  placeholderImage: { backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  produtoInfo: { flex: 1 },
  produtoNome: { fontSize: 16, fontWeight: '700', color: '#202411', marginBottom: 8 },
  produtoPreco: { fontSize: 18, fontWeight: '700', color: '#BEEE02', marginBottom: 8 },
  categoriaTag: { backgroundColor: '#F3F4F6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' },
  categoriaText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  produtoActions: { flexDirection: 'row', gap: 8 },
  toggleButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  editButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center' },
  deleteButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: 24, marginTop: 100 },
  emptyIcon: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#202411', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
  emptyButton: { backgroundColor: '#BEEE02', paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
  emptyButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  modalBody: { padding: 24, maxHeight: 400 },
  photosScroll: { marginHorizontal: -24, paddingHorizontal: 24, marginBottom: 20 },
  photoCard: { position: 'relative', marginRight: 12 },
  photo: { width: 100, height: 100, borderRadius: 12 },
  removePhotoButton: { position: 'absolute', top: -8, right: -8, backgroundColor: '#FFFFFF', borderRadius: 12 },
  addPhotoButton: { width: 100, height: 100, borderRadius: 12, backgroundColor: '#F9FAFB', borderWidth: 2, borderColor: '#E5E7EB', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontSize: 12, color: '#6B7280', marginTop: 8 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#202411', marginBottom: 8 },
  input: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, fontSize: 16, color: '#202411', borderWidth: 1, borderColor: '#E5E7EB' },
  priceInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderRadius: 12, paddingLeft: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  currency: { fontSize: 16, fontWeight: '700', color: '#202411', marginRight: 8 },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  chipsScroll: { marginHorizontal: -24, paddingHorizontal: 24 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F9FAFB', marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  chipActive: { backgroundColor: '#BEEE02', borderColor: '#BEEE02' },
  chipText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  chipTextActive: { color: '#202411' },
  modalActions: { flexDirection: 'row', padding: 24, gap: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  cancelButton: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cancelButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  saveButton: { flex: 1, backgroundColor: '#BEEE02', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
});
