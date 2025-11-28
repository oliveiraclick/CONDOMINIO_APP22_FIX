import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Modal, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Categoria {
  id: string;
  nome: string;
  descricao?: string;
  icone?: string;
  ativo: boolean;
}

interface Subcategoria {
  id: string;
  nome: string;
  categoria_id: string;
  categoria_nome?: string;
  descricao?: string;
  ativo: boolean;
}

export default function CategoriasScreen() {
  const router = useRouter();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([]);
  const [showCategoriaModal, setShowCategoriaModal] = useState(false);
  const [showSubcategoriaModal, setShowSubcategoriaModal] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [editingSubcategoria, setEditingSubcategoria] = useState<Subcategoria | null>(null);
  const [selectedCategoriaId, setSelectedCategoriaId] = useState<string>('');
  
  // Form state - Categoria
  const [catNome, setCatNome] = useState('');
  const [catDescricao, setCatDescricao] = useState('');
  const [catIcone, setCatIcone] = useState('');
  
  // Form state - Subcategoria
  const [subNome, setSubNome] = useState('');
  const [subDescricao, setSubDescricao] = useState('');
  const [subCategoriaId, setSubCategoriaId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Load categorias
      const catResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/categorias`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (catResponse.ok) {
        const data = await catResponse.json();
        setCategorias(data);
      }

      // Load subcategorias
      const subResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (subResponse.ok) {
        const data = await subResponse.json();
        setSubcategorias(data);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  // ==================== CATEGORIA FUNCTIONS ====================

  const openCreateCategoriaModal = () => {
    setEditingCategoria(null);
    setCatNome('');
    setCatDescricao('');
    setCatIcone('');
    setShowCategoriaModal(true);
  };

  const openEditCategoriaModal = (categoria: Categoria) => {
    setEditingCategoria(categoria);
    setCatNome(categoria.nome);
    setCatDescricao(categoria.descricao || '');
    setCatIcone(categoria.icone || '');
    setShowCategoriaModal(true);
  };

  const handleSaveCategoria = async () => {
    if (!catNome.trim()) {
      Alert.alert('Atenção', 'Preencha o nome da categoria');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const body = {
        nome: catNome,
        descricao: catDescricao,
        icone: catIcone,
      };

      let response;
      if (editingCategoria) {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/categorias/${editingCategoria.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      } else {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/categorias`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      }

      if (response.ok) {
        Alert.alert('Sucesso', editingCategoria ? 'Categoria atualizada' : 'Categoria criada');
        setShowCategoriaModal(false);
        loadData();
      } else {
        const errorData = await response.json();
        Alert.alert('Erro', errorData.detail || 'Erro ao salvar categoria');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
      console.error(error);
    }
  };

  const handleDeleteCategoria = async (categoriaId: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja realmente excluir esta categoria?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              console.log('🗑️ Tentando excluir categoria:', categoriaId);
              console.log('Token:', token ? 'Presente' : 'Ausente');
              
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/categorias/${categoriaId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              console.log('Status da resposta:', response.status);

              if (response.ok) {
                const data = await response.json();
                console.log('Resposta:', data);
                Alert.alert('Sucesso!', 'Categoria excluída com sucesso!');
                await loadData();
              } else {
                const errorData = await response.json().catch(() => ({ detail: 'Erro desconhecido' }));
                console.error('Erro do servidor:', errorData);
                Alert.alert('Erro', `Não foi possível excluir: ${errorData.detail || response.statusText}`);
              }
            } catch (error) {
              console.error('Erro na requisição:', error);
              Alert.alert('Erro', `Erro ao conectar: ${error}`);
            }
          },
        },
      ]
    );
  };

  // ==================== SUBCATEGORIA FUNCTIONS ====================

  const openCreateSubcategoriaModal = (categoriaId: string) => {
    setEditingSubcategoria(null);
    setSubNome('');
    setSubDescricao('');
    setSubCategoriaId(categoriaId);
    setShowSubcategoriaModal(true);
  };

  const openEditSubcategoriaModal = (subcategoria: Subcategoria) => {
    setEditingSubcategoria(subcategoria);
    setSubNome(subcategoria.nome);
    setSubDescricao(subcategoria.descricao || '');
    setSubCategoriaId(subcategoria.categoria_id);
    setShowSubcategoriaModal(true);
  };

  const handleSaveSubcategoria = async () => {
    if (!subNome.trim()) {
      Alert.alert('Atenção', 'Preencha o nome da subcategoria');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const body = {
        nome: subNome,
        descricao: subDescricao,
        categoria_id: subCategoriaId,
      };

      let response;
      if (editingSubcategoria) {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias/${editingSubcategoria.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      } else {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      }

      if (response.ok) {
        Alert.alert('Sucesso', editingSubcategoria ? 'Subcategoria atualizada' : 'Subcategoria criada');
        setShowSubcategoriaModal(false);
        loadData();
      } else {
        const errorData = await response.json();
        Alert.alert('Erro', errorData.detail || 'Erro ao salvar subcategoria');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
      console.error(error);
    }
  };

  const handleDeleteSubcategoria = async (subcategoriaId: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja realmente excluir esta subcategoria?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/subcategorias/${subcategoriaId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Subcategoria excluída');
                loadData();
              } else {
                Alert.alert('Erro', 'Erro ao excluir subcategoria');
              }
            } catch (error) {
              Alert.alert('Erro', 'Não foi possível conectar ao servidor');
              console.error(error);
            }
          },
        },
      ]
    );
  };

  const getSubcategoriasByCategoria = (categoriaId: string) => {
    return subcategorias.filter(sub => sub.categoria_id === categoriaId);
  };

  const ICON_OPTIONS = ['book', 'construct', 'medical', 'restaurant', 'fitness', 'car', 'home', 'cut'];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Categorias e Subcategorias</Text>
        <TouchableOpacity onPress={openCreateCategoriaModal} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {categorias.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="folder-outline" size={56} color="#D0E08B" />
            </View>
            <Text style={styles.emptyTitle}>Nenhuma categoria criada</Text>
            <Text style={styles.emptyText}>Crie categorias para organizar os serviços</Text>
          </View>
        ) : (
          categorias.map((categoria) => (
            <View key={categoria.id} style={styles.categoriaCard}>
              <View style={styles.categoriaHeader}>
                {categoria.icone && (
                  <View style={styles.categoriaIcon}>
                    <Ionicons name={categoria.icone as any} size={28} color="#202411" />
                  </View>
                )}
                <View style={styles.categoriaInfo}>
                  <Text style={styles.categoriaNome}>{categoria.nome}</Text>
                  {categoria.descricao && (
                    <Text style={styles.categoriaDesc}>{categoria.descricao}</Text>
                  )}
                </View>
                <View style={styles.categoriaActions}>
                  <TouchableOpacity onPress={() => openEditCategoriaModal(categoria)}>
                    <Ionicons name="create" size={20} color="#202411" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteCategoria(categoria.id)}>
                    <Ionicons name="trash" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Subcategorias */}
              <View style={styles.subcategoriasContainer}>
                <View style={styles.subcategoriasHeader}>
                  <Text style={styles.subcategoriasTitle}>Subcategorias</Text>
                  <TouchableOpacity
                    style={styles.addSubButton}
                    onPress={() => openCreateSubcategoriaModal(categoria.id)}
                  >
                    <Ionicons name="add-circle" size={20} color="#202411" />
                    <Text style={styles.addSubButtonText}>Adicionar</Text>
                  </TouchableOpacity>
                </View>

                {getSubcategoriasByCategoria(categoria.id).map((sub) => (
                  <View key={sub.id} style={styles.subcategoriaItem}>
                    <View style={styles.subcategoriaInfo}>
                      <Ionicons name="chevron-forward" size={16} color="#6B7280" />
                      <Text style={styles.subcategoriaNome}>{sub.nome}</Text>
                    </View>
                    <View style={styles.subcategoriaActions}>
                      <TouchableOpacity onPress={() => openEditSubcategoriaModal(sub)}>
                        <Ionicons name="create-outline" size={18} color="#202411" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteSubcategoria(sub.id)}>
                        <Ionicons name="trash-outline" size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                {getSubcategoriasByCategoria(categoria.id).length === 0 && (
                  <Text style={styles.noSubcategorias}>Nenhuma subcategoria</Text>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal Categoria */}
      <Modal visible={showCategoriaModal} animationType="slide" onRequestClose={() => setShowCategoriaModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingCategoria ? 'Editar Categoria' : 'Nova Categoria'}</Text>
            <TouchableOpacity onPress={() => setShowCategoriaModal(false)}>
              <Ionicons name="close" size={28} color="#202411" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.label}>Nome *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Educação"
              value={catNome}
              onChangeText={setCatNome}
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Descrição</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descrição da categoria"
              value={catDescricao}
              onChangeText={setCatDescricao}
              multiline
              numberOfLines={3}
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Ícone</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconSelector}>
              {ICON_OPTIONS.map((iconName) => (
                <TouchableOpacity
                  key={iconName}
                  style={[styles.iconOption, catIcone === iconName && styles.iconOptionSelected]}
                  onPress={() => setCatIcone(iconName)}
                >
                  <Ionicons name={iconName as any} size={24} color={catIcone === iconName ? '#202411' : '#6B7280'} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveCategoria}>
              <Text style={styles.saveButtonText}>
                {editingCategoria ? 'Atualizar' : 'Criar Categoria'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Subcategoria */}
      <Modal visible={showSubcategoriaModal} animationType="slide" onRequestClose={() => setShowSubcategoriaModal(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingSubcategoria ? 'Editar Subcategoria' : 'Nova Subcategoria'}</Text>
            <TouchableOpacity onPress={() => setShowSubcategoriaModal(false)}>
              <Ionicons name="close" size={28} color="#202411" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.label}>Nome *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Aula de Violão"
              value={subNome}
              onChangeText={setSubNome}
              placeholderTextColor="#9CA3AF"
            />

            <Text style={styles.label}>Descrição</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Descrição da subcategoria"
              value={subDescricao}
              onChangeText={setSubDescricao}
              multiline
              numberOfLines={3}
              placeholderTextColor="#9CA3AF"
            />

            <TouchableOpacity style={styles.saveButton} onPress={handleSaveSubcategoria}>
              <Text style={styles.saveButtonText}>
                {editingSubcategoria ? 'Atualizar' : 'Criar Subcategoria'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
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
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#BEEE02',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    marginTop: 80,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
    marginTop: 24,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  categoriaCard: {
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoriaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoriaIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#D0E08B',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  categoriaInfo: {
    flex: 1,
  },
  categoriaNome: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  categoriaDesc: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoriaActions: {
    flexDirection: 'row',
    gap: 12,
  },
  subcategoriasContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 16,
    marginTop: 4,
  },
  subcategoriasHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subcategoriasTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  addSubButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
  },
  addSubButtonText: {
    fontSize: 13,
    color: '#202411',
    fontWeight: '600',
  },
  subcategoriaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingLeft: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
  },
  subcategoriaInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subcategoriaNome: {
    fontSize: 15,
    color: '#202411',
    fontWeight: '500',
  },
  subcategoriaActions: {
    flexDirection: 'row',
    gap: 12,
    paddingRight: 8,
  },
  noSubcategorias: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 16,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#202411',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    color: '#202411',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  iconSelector: {
    flexDirection: 'row',
    marginBottom: 8,
    marginTop: 8,
  },
  iconOption: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  iconOptionSelected: {
    borderColor: '#BEEE02',
    backgroundColor: '#BEEE02',
  },
  saveButton: {
    backgroundColor: '#BEEE02',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 32,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
});
