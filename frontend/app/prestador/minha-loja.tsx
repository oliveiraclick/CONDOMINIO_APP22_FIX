import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Image, Alert, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

const CATEGORIAS = ['Alimentação', 'Bebidas', 'Padaria', 'Confeitaria', 'Hortifruti', 'Açougue', 'Mercearia', 'Outros'];

interface Loja {
  id: string;
  nome: string;
  descricao: string;
  logo?: string;
  banner?: string;
  telefone?: string;
  horario_funcionamento?: string;
  categoria_loja?: string;
}

export default function MinhaLojaScreen() {
  const router = useRouter();
  const [loja, setLoja] = useState<Loja | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState(false);
  
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [telefone, setTelefone] = useState('');
  const [horario, setHorario] = useState('');
  const [categoria, setCategoria] = useState('');

  useEffect(() => {
    loadLoja();
  }, []);

  const loadLoja = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/minha-loja`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setLoja(data);
        setNome(data.nome);
        setDescricao(data.descricao);
        setLogo(data.logo || '');
        setBanner(data.banner || '');
        setTelefone(data.telefone || '');
        setHorario(data.horario_funcionamento || '');
        setCategoria(data.categoria_loja || '');
      } else if (response.status === 404) {
        setLoja(null);
        setEditing(true);
      }
    } catch (error) {
      console.error('Erro ao carregar loja:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLoja();
    setRefreshing(false);
  };

  const pickImage = async (tipo: 'logo' | 'banner') => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: tipo === 'logo' ? [1, 1] : [16, 9],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      if (tipo === 'logo') {
        setLogo(base64Image);
      } else {
        setBanner(base64Image);
      }
    }
  };

  const handleSave = async () => {
    if (!nome.trim() || !descricao.trim()) {
      Alert.alert('Erro', 'Preencha nome e descrição');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const lojaData = {
        nome: nome.trim(),
        descricao: descricao.trim(),
        logo: logo || undefined,
        banner: banner || undefined,
        telefone: telefone || undefined,
        horario_funcionamento: horario || undefined,
        categoria_loja: categoria || undefined,
      };

      const method = loja ? 'PUT' : 'POST';
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/minha-loja`, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(lojaData),
      });

      if (response.ok) {
        Alert.alert('Sucesso', loja ? 'Loja atualizada!' : 'Loja criada!');
        setEditing(false);
        await loadLoja();
      } else {
        Alert.alert('Erro', 'Erro ao salvar loja');
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao conectar');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Minha Loja</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Carregando...</Text>
        </View>
      </View>
    );
  }

  if (!loja && !editing) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#202411" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Minha Loja</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="storefront-outline" size={64} color="#D0E08B" />
          </View>
          <Text style={styles.emptyTitle}>Crie sua loja</Text>
          <Text style={styles.emptyText}>Comece a vender seus produtos online</Text>
          <TouchableOpacity style={styles.createButton} onPress={() => setEditing(true)}>
            <Text style={styles.createButtonText}>Criar Loja</Text>
          </TouchableOpacity>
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
        <Text style={styles.headerTitle}>Minha Loja</Text>
        {!editing && (
          <TouchableOpacity onPress={() => setEditing(true)} style={styles.editButton}>
            <Ionicons name="create-outline" size={22} color="#202411" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#BEEE02" />}
        showsVerticalScrollIndicator={false}
      >
        {/* Banner */}
        <TouchableOpacity
          style={styles.bannerContainer}
          onPress={() => editing && pickImage('banner')}
          disabled={!editing}
        >
          {banner ? (
            <Image source={{ uri: banner }} style={styles.banner} />
          ) : (
            <View style={[styles.banner, styles.placeholderBanner]}>
              <Ionicons name="image-outline" size={32} color="#9CA3AF" />
              {editing && <Text style={styles.placeholderText}>Adicionar Banner</Text>}
            </View>
          )}
          {editing && banner && (
            <View style={styles.imageOverlay}>
              <Ionicons name="camera" size={24} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>

        {/* Logo */}
        <View style={styles.logoWrapper}>
          <TouchableOpacity
            style={styles.logoContainer}
            onPress={() => editing && pickImage('logo')}
            disabled={!editing}
          >
            {logo ? (
              <Image source={{ uri: logo }} style={styles.logo} />
            ) : (
              <View style={[styles.logo, styles.placeholderLogo]}>
                <Ionicons name="camera-outline" size={24} color="#9CA3AF" />
              </View>
            )}
            {editing && (
              <View style={styles.logoEditBadge}>
                <Ionicons name="camera" size={16} color="#202411" />
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.formSection}>
          {/* Nome */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Nome da Loja *</Text>
            <TextInput
              style={[styles.input, !editing && styles.inputDisabled]}
              value={nome}
              onChangeText={setNome}
              editable={editing}
              placeholder="Nome da sua loja"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          {/* Categoria */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Categoria</Text>
            {editing ? (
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
            ) : (
              <Text style={styles.readOnlyText}>{categoria || 'Não informado'}</Text>
            )}
          </View>

          {/* Descrição */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Descrição *</Text>
            <TextInput
              style={[styles.input, styles.textArea, !editing && styles.inputDisabled]}
              value={descricao}
              onChangeText={setDescricao}
              editable={editing}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Descreva sua loja..."
              placeholderTextColor="#9CA3AF"
            />
          </View>

          {/* Telefone */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Telefone</Text>
            <TextInput
              style={[styles.input, !editing && styles.inputDisabled]}
              value={telefone}
              onChangeText={setTelefone}
              editable={editing}
              placeholder="(00) 00000-0000"
              keyboardType="phone-pad"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          {/* Horário */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Horário de Funcionamento</Text>
            <TextInput
              style={[styles.input, !editing && styles.inputDisabled]}
              value={horario}
              onChangeText={setHorario}
              editable={editing}
              placeholder="Ex: Seg-Sex 8h-18h"
              placeholderTextColor="#9CA3AF"
            />
          </View>

          {editing && (
            <View style={styles.buttonGroup}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setEditing(false);
                  if (loja) loadLoja();
                }}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  editButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#202411' },
  content: { flex: 1 },
  bannerContainer: { position: 'relative' },
  banner: { width: '100%', height: 160, backgroundColor: '#E5E7EB' },
  placeholderBanner: { alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontSize: 14, color: '#9CA3AF', marginTop: 8 },
  imageOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  logoWrapper: { alignItems: 'center', marginTop: -40 },
  logoContainer: { position: 'relative' },
  logo: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, borderColor: '#FFFFFF' },
  placeholderLogo: { backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  logoEditBadge: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: '#BEEE02', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  formSection: { padding: 24 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#202411', marginBottom: 8 },
  input: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, fontSize: 16, color: '#202411', borderWidth: 1, borderColor: '#E5E7EB' },
  inputDisabled: { backgroundColor: '#FAFAFA', color: '#6B7280' },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  readOnlyText: { fontSize: 16, color: '#6B7280', paddingVertical: 8 },
  chipsScroll: { marginHorizontal: -24, paddingHorizontal: 24, marginBottom: -10 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#F9FAFB', marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  chipActive: { backgroundColor: '#BEEE02', borderColor: '#BEEE02' },
  chipText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  chipTextActive: { color: '#202411' },
  buttonGroup: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelButton: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cancelButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  saveButton: { flex: 1, backgroundColor: '#BEEE02', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  emptyIcon: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#F9FAFB', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  emptyTitle: { fontSize: 24, fontWeight: '700', color: '#202411', marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#6B7280', marginBottom: 32, textAlign: 'center' },
  createButton: { backgroundColor: '#BEEE02', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 12 },
  createButtonText: { fontSize: 16, fontWeight: '700', color: '#202411' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: '#6B7280' },
});
