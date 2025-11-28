import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Modal, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface CardGroup {
  id: string;
  nome: string;
  descricao: string;
  icone: string;
  cor: string;
  category_ids: string[];
  ativo: boolean;
}

interface Category {
  id: string;
  nome: string;
  icone?: string;
}

export default function CardGroupsScreen() {
  const router = useRouter();
  const [cardGroups, setCardGroups] = useState<CardGroup[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingCardGroup, setEditingCardGroup] = useState<CardGroup | null>(null);
  
  // Form state
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [icone, setIcone] = useState('');
  const [cor, setCor] = useState('#3b82f6');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Load card groups
      const cgResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/card-groups`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (cgResponse.ok) {
        const data = await cgResponse.json();
        setCardGroups(data);
      }

      // Load categories (novo sistema)
      const catResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/categorias`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (catResponse.ok) {
        const data = await catResponse.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  const openCreateModal = () => {
    setEditingCardGroup(null);
    setNome('');
    setDescricao('');
    setIcone('');
    setCor('#3b82f6');
    setSelectedCategories([]);
    setShowModal(true);
  };

  const openEditModal = (cardGroup: CardGroup) => {
    setEditingCardGroup(cardGroup);
    setNome(cardGroup.nome);
    setDescricao(cardGroup.descricao);
    setIcone(cardGroup.icone);
    setCor(cardGroup.cor);
    setSelectedCategories(cardGroup.category_ids);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!nome.trim() || !descricao.trim() || !icone.trim()) {
      Alert.alert('Atenção', 'Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const body = {
        nome,
        descricao,
        icone,
        cor,
        category_ids: selectedCategories,
      };

      let response;
      if (editingCardGroup) {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/card-groups/${editingCardGroup.id}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      } else {
        response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/card-groups`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
      }

      if (response.ok) {
        Alert.alert('Sucesso', editingCardGroup ? 'Card atualizado' : 'Card criado com sucesso');
        setShowModal(false);
        loadData();
      } else {
        const errorData = await response.json();
        Alert.alert('Erro', errorData.detail || 'Erro ao salvar card');
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível conectar ao servidor');
      console.error(error);
    }
  };

  const handleDelete = async (cardGroupId: string) => {
    Alert.alert(
      'Confirmar Exclusão',
      'Deseja realmente excluir este card?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/card-groups/${cardGroupId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              if (response.ok) {
                Alert.alert('Sucesso', 'Card excluído com sucesso');
                loadData();
              } else {
                Alert.alert('Erro', 'Erro ao excluir card');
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

  const toggleCategory = (categoryId: string) => {
    if (selectedCategories.includes(categoryId)) {
      setSelectedCategories(selectedCategories.filter(id => id !== categoryId));
    } else {
      setSelectedCategories([...selectedCategories, categoryId]);
    }
  };

  const ICON_OPTIONS = [
    'book', 'musical-notes', 'construct', 'pizza', 'car', 'fitness',
    'medkit', 'briefcase', 'home', 'school', 'restaurant', 'cut'
  ];

  const COLOR_OPTIONS = [
    '#3b82f6', // blue
    '#ec4899', // pink
    '#f59e0b', // orange
    '#10b981', // green
    '#8b5cf6', // purple
    '#ef4444', // red
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#202411" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gerenciar Cards</Text>
        <TouchableOpacity onPress={openCreateModal} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#202411" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {cardGroups.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="grid-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>Nenhum card criado</Text>
            <Text style={styles.emptyText}>Crie cards para organizar os serviços</Text>
          </View>
        ) : (
          cardGroups.map((cardGroup) => (
            <View key={cardGroup.id} style={[styles.cardGroupCard, { borderLeftColor: cardGroup.cor }]}>
              <View style={styles.cardGroupHeader}>
                <View style={[styles.iconCircle, { backgroundColor: `${cardGroup.cor}20` }]}>
                  <Ionicons name={cardGroup.icone as any} size={32} color={cardGroup.cor} />
                </View>
                <View style={styles.cardGroupInfo}>
                  <Text style={styles.cardGroupName}>{cardGroup.nome}</Text>
                  <Text style={styles.cardGroupDesc}>{cardGroup.descricao}</Text>
                  <Text style={styles.cardGroupCategories}>
                    {cardGroup.category_ids.length} categorias associadas
                  </Text>
                </View>
              </View>
              
              <View style={styles.cardGroupActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => openEditModal(cardGroup)}
                >
                  <Ionicons name="create" size={20} color="#202411" />
                  <Text style={styles.editButtonText}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(cardGroup.id)}
                >
                  <Ionicons name="trash" size={20} color="#ef4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Modal de Criar/Editar */}
      <Modal
        visible={showModal}
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingCardGroup ? 'Editar Card' : 'Novo Card'}
            </Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={28} color="#202411" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.label}>Nome do Card *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Educação"
              value={nome}
              onChangeText={setNome}
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.label}>Descrição *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Ex: Aulas e cursos (inglês, violão, reforço escolar)"
              value={descricao}
              onChangeText={setDescricao}
              multiline
              numberOfLines={3}
              placeholderTextColor="#9ca3af"
            />

            <Text style={styles.label}>Ícone *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconSelector}>
              {ICON_OPTIONS.map((iconName) => (
                <TouchableOpacity
                  key={iconName}
                  style={[
                    styles.iconOption,
                    icone === iconName && styles.iconOptionSelected,
                  ]}
                  onPress={() => setIcone(iconName)}
                >
                  <Ionicons name={iconName as any} size={28} color={icone === iconName ? '#202411' : '#6B7280'} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Cor *</Text>
            <View style={styles.colorSelector}>
              {COLOR_OPTIONS.map((colorValue) => (
                <TouchableOpacity
                  key={colorValue}
                  style={[
                    styles.colorOption,
                    { backgroundColor: colorValue },
                    cor === colorValue && styles.colorOptionSelected,
                  ]}
                  onPress={() => setCor(colorValue)}
                >
                  {cor === colorValue && (
                    <Ionicons name="checkmark" size={24} color="#fff" />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Categorias Associadas</Text>
            <View style={styles.categoriesContainer}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryChip,
                    selectedCategories.includes(category.id) && styles.categoryChipSelected,
                  ]}
                  onPress={() => toggleCategory(category.id)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategories.includes(category.id) && styles.categoryChipTextSelected,
                    ]}
                  >
                    {category.nome}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Ionicons name="checkmark" size={24} color="#fff" />
              <Text style={styles.saveButtonText}>
                {editingCardGroup ? 'Atualizar Card' : 'Criar Card'}
              </Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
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
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  cardGroupCard: {
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    padding: 20,
    borderRadius: 16,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardGroupInfo: {
    flex: 1,
  },
  cardGroupName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 6,
  },
  cardGroupDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
  cardGroupCategories: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  cardGroupActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 16,
    marginTop: 4,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  editButtonText: {
    color: '#202411',
    fontWeight: '600',
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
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
  colorSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  colorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorOptionSelected: {
    borderColor: '#202411',
    borderWidth: 4,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryChipSelected: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#202411',
    fontWeight: '600',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#BEEE02',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 32,
  },
  saveButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
});
