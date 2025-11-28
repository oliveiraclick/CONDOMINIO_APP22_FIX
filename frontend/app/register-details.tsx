import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, KeyboardAvoidingView, Platform, Modal, FlatList, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Imports de ImagePicker e DocumentPicker removidos - não mais necessários
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Condominio {
  id: string;
  nome: string;
  endereco: string;
  cidade: string;
}

interface ServiceCategory {
  id: string;
  nome: string;
  descricao?: string;
  icone?: string;
  ativo: boolean;
}

export default function RegisterDetailsScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { email, password, nome, telefone, userType } = params;

  const [condominios, setCondominios] = useState<Condominio[]>([]);
  const [selectedCondominio, setSelectedCondominio] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cpf, setCpf] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [unidade, setUnidade] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Category selection states
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (userType === 'morador' && searchQuery.length >= 2) {
      searchCondominios();
    } else if (searchQuery.length < 2) {
      setCondominios([]);
    }
  }, [searchQuery]);

  // Load service categories for prestadores
  useEffect(() => {
    if (userType === 'prestador' || userType === 'entretenimento') {
      loadCategories();
    }
  }, [userType]);

  const loadCategories = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-categories`);
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Erro ao buscar categorias:', error);
      Alert.alert('Erro', 'Não foi possível carregar as categorias de serviço');
    }
  };

  const searchCondominios = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/condominios/search/${encodeURIComponent(searchQuery)}`);
      if (response.ok) {
        const data = await response.json();
        setCondominios(data);
      }
    } catch (error) {
      console.error('Erro ao buscar condomínios:', error);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => {
      if (prev.includes(categoryId)) {
        return prev.filter(id => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };

  // Funções de upload de documentos removidas - não mais necessárias

  const validateCPF = (cpf: string): boolean => {
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{10}$/.test(cpf)) return false;
    
    // Validação do primeiro dígito verificador
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let digit = 11 - (sum % 11);
    if (digit >= 10) digit = 0;
    if (digit !== parseInt(cpf.charAt(9))) return false;
    
    // Validação do segundo dígito verificador
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cpf.charAt(i)) * (11 - i);
    }
    digit = 11 - (sum % 11);
    if (digit >= 10) digit = 0;
    if (digit !== parseInt(cpf.charAt(10))) return false;
    
    return true;
  };

  const validateCNPJ = (cnpj: string): boolean => {
    cnpj = cnpj.replace(/[^\d]/g, '');
    if (cnpj.length !== 14) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{13}$/.test(cnpj)) return false;
    
    // Validação dos dígitos verificadores
    let size = cnpj.length - 2;
    let numbers = cnpj.substring(0, size);
    const digits = cnpj.substring(size);
    let sum = 0;
    let pos = size - 7;
    
    for (let i = size; i >= 1; i--) {
      sum += parseInt(numbers.charAt(size - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    
    let result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(0))) return false;
    
    size = size + 1;
    numbers = cnpj.substring(0, size);
    sum = 0;
    pos = size - 7;
    
    for (let i = size; i >= 1; i--) {
      sum += parseInt(numbers.charAt(size - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    
    result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    if (result !== parseInt(digits.charAt(1))) return false;
    
    return true;
  };

  const handleRegister = async () => {
    // Validação de email (obrigatório para todos)
    if (!email || email.trim() === '') {
      setErrorMessage('Por favor, preencha o email');
      Alert.alert('Campo Obrigatório', 'Por favor, preencha o email');
      return;
    }

    // Validação para Morador
    if (userType === 'morador') {
      if (!selectedCondominio) {
        setErrorMessage('Por favor, selecione um condomínio');
        Alert.alert('Campo Obrigatório', 'Por favor, selecione um condomínio');
        return;
      }
      if (!cpf || cpf.trim() === '') {
        setErrorMessage('Por favor, preencha o CPF');
        Alert.alert('Campo Obrigatório', 'Por favor, preencha o CPF');
        return;
      }
      if (!validateCPF(cpf)) {
        setErrorMessage('CPF inválido. Verifique o formato e tente novamente.');
        Alert.alert('CPF Inválido', 'Por favor, verifique o CPF digitado');
        return;
      }
      if (!unidade || unidade.trim() === '') {
        setErrorMessage('Por favor, preencha a unidade');
        Alert.alert('Campo Obrigatório', 'Por favor, preencha a unidade');
        return;
      }
    }

    // Validação para Prestador/Entretenimento
    if (userType === 'prestador' || userType === 'entretenimento') {
      if (!cnpj || cnpj.trim() === '') {
        setErrorMessage('Por favor, preencha o CNPJ ou CPF');
        Alert.alert('Campo Obrigatório', 'Por favor, preencha o CNPJ ou CPF');
        return;
      }
      
      // Validar formato
      const numeros = cnpj.replace(/[^\d]/g, '');
      if (numeros.length === 11) {
        if (!validateCPF(numeros)) {
          setErrorMessage('CPF inválido. Verifique o formato e tente novamente.');
          Alert.alert('CPF Inválido', 'Por favor, verifique o CPF digitado');
          return;
        }
      } else if (numeros.length === 14) {
        if (!validateCNPJ(numeros)) {
          setErrorMessage('CNPJ inválido. Verifique o formato e tente novamente.');
          Alert.alert('CNPJ Inválido', 'Por favor, verifique o CNPJ digitado');
          return;
        }
      } else {
        setErrorMessage('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos');
        Alert.alert('Formato Inválido', 'CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos');
        return;
      }
      
      if (selectedCategories.length === 0) {
        setErrorMessage('Por favor, selecione pelo menos uma categoria de serviço');
        Alert.alert('Campo Obrigatório', 'Por favor, selecione pelo menos uma categoria de serviço');
        return;
      }
    }

    setLoading(true);
    try {
      const registerData: any = {
        email,
        password,
        nome,
        telefone,
        user_type: userType,
      };

      if (userType === 'morador') {
        registerData.condominio_id = selectedCondominio;
        registerData.cpf = cpf;
        registerData.unidade = unidade;
      } else if (userType === 'prestador' || userType === 'entretenimento') {
        // Prestador não escolhe condomínios - atende todos
        registerData.cnpj = cnpj;
        registerData.category_ids = selectedCategories;
      }

      console.log('🔍 Dados de registro:', JSON.stringify(registerData, null, 2));

      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerData),
      });

      const data = await response.json();
      console.log('📝 Resposta do servidor:', JSON.stringify(data, null, 2));
      console.log('📊 Status HTTP:', response.status);

      if (response.ok) {
        console.log('✅✅✅ CADASTRO REALIZADO COM SUCESSO! ✅✅✅');
        await AsyncStorage.setItem('token', data.access_token);
        await AsyncStorage.setItem('user', JSON.stringify(data.user));
        
        setErrorMessage(''); // Limpar erro
        
        // Redirecionar de acordo com o tipo de usuário
        if (userType === 'morador') {
          console.log('🏠 Redirecionando para home do morador...');
          router.replace('/morador/home' as any);
        } else if (userType === 'prestador' || userType === 'entretenimento') {
          console.log('🔧 Redirecionando para assinatura...');
          router.replace('/prestador/assinatura' as any);
        }
      } else {
        const errorMsg = data.detail || 'Erro ao realizar cadastro';
        console.error('❌❌❌ ERRO NO CADASTRO ❌❌❌');
        console.error('❌ Mensagem:', errorMsg);
        console.error('❌ Status:', response.status);
        console.error('❌ Dados completos:', JSON.stringify(data, null, 2));
        
        // Mostrar erro na tela
        setErrorMessage(errorMsg);
        
        // Também mostrar alert
        Alert.alert(
          'Erro no Cadastro',
          errorMsg,
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      const errorMsg = error?.message || 'Erro desconhecido';
      console.error('❌ Erro na requisição:', error);
      console.error('❌ Mensagem de erro:', errorMsg);
      console.error('❌ Stack trace:', error?.stack);
      
      Alert.alert(
        'Erro de Conexão',
        `Não foi possível conectar ao servidor.\n\nDetalhes: ${errorMsg}`,
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Complete seu cadastro</Text>
          <Text style={styles.subtitle}>Tipo: {userType === 'morador' ? 'Morador' : 'Prestador'}</Text>
        </View>

        <View style={styles.form}>
          {errorMessage !== '' && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={24} color="#ef4444" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}
          
          {userType === 'morador' ? (
            <>
              <Text style={styles.label}>Busque seu condomínio *</Text>
              <TextInput
                style={styles.input}
                placeholder="Digite nome, cidade ou CEP do condomínio..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#999"
              />
              
              {searchQuery.length > 0 && searchQuery.length < 2 && (
                <Text style={styles.hint}>Digite pelo menos 2 caracteres para buscar</Text>
              )}

              {condominios.length > 0 && (
                <>
                  <Text style={styles.label}>Resultados:</Text>
                  {condominios.map((cond) => (
                    <TouchableOpacity
                      key={cond.id}
                      style={[
                        styles.condominioItem,
                        selectedCondominio === cond.id && styles.condominioItemSelected
                      ]}
                      onPress={() => {
                        setSelectedCondominio(cond.id);
                        setSearchQuery(cond.nome);
                        setCondominios([]);
                      }}
                    >
                      <View style={styles.radioOuter}>
                        {selectedCondominio === cond.id && <View style={styles.radioInner} />}
                      </View>
                      <View style={styles.condominioInfo}>
                        <Text style={styles.condominioName}>{cond.nome}</Text>
                        <Text style={styles.condominioAddress}>{cond.endereco} - {cond.cidade}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </>
              )}

              {searchQuery.length >= 2 && condominios.length === 0 && (
                <Text style={styles.hint}>Nenhum condomínio encontrado</Text>
              )}

              <TextInput
                style={styles.input}
                placeholder="CPF *"
                value={cpf}
                onChangeText={setCpf}
                keyboardType="numeric"
                placeholderTextColor="#999"
              />
              <TextInput
                style={styles.input}
                placeholder="Unidade (ex: Apto 101) *"
                value={unidade}
                onChangeText={setUnidade}
                placeholderTextColor="#999"
              />
            </>
          ) : (
            <>
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  {userType === 'entretenimento' 
                    ? 'Como prestador de entretenimento, você poderá atender eventos em TODOS os condomínios após aprovação.'
                    : 'Como prestador, você poderá atender solicitações de TODOS os condomínios cadastrados na plataforma após a aprovação do administrador.'}
                </Text>
              </View>

              <TextInput
                style={styles.input}
                placeholder="CNPJ ou CPF *"
                value={cnpj}
                onChangeText={setCnpj}
                keyboardType="numeric"
                placeholderTextColor="#999"
              />

              <Text style={styles.label}>Categorias de Serviço *</Text>
              <TouchableOpacity
                style={styles.categoryButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.categoryButtonText}>
                  {selectedCategories.length === 0
                    ? 'Selecione as categorias'
                    : `${selectedCategories.length} categoria(s) selecionada(s)`}
                </Text>
                <Text style={styles.arrowIcon}>›</Text>
              </TouchableOpacity>

              {selectedCategories.length > 0 && (
                <View style={styles.selectedCategoriesContainer}>
                  {categories
                    .filter(cat => selectedCategories.includes(cat.id))
                    .map(cat => (
                      <View key={cat.id} style={styles.categoryChip}>
                        <Text style={styles.categoryChipText}>{cat.nome}</Text>
                        <TouchableOpacity onPress={() => toggleCategory(cat.id)}>
                          <Text style={styles.removeChip}>×</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                </View>
              )}
            </>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Cadastrando...' : 'Finalizar Cadastro'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal de Seleção de Categorias */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecione as Categorias</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={categories}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.categoryItem}
                  onPress={() => toggleCategory(item.id)}
                >
                  <View style={styles.checkboxOuter}>
                    {selectedCategories.includes(item.id) && (
                      <Text style={styles.checkmark}>✓</Text>
                    )}
                  </View>
                  <View style={styles.categoryItemInfo}>
                    <Text style={styles.categoryItemName}>{item.nome}</Text>
                    {item.descricao && (
                      <Text style={styles.categoryItemDescription}>{item.descricao}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>Nenhuma categoria disponível</Text>
                </View>
              }
            />

            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Confirmar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#202411',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  form: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 12,
  },
  infoBox: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  infoText: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
  },

  condominioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    marginBottom: 12,
  },
  condominioItemSelected: {
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#BEEE02',
  },
  checkboxOuter: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkmark: {
    color: '#202411',
    fontSize: 16,
    fontWeight: 'bold',
  },
  condominioInfo: {
    flex: 1,
  },
  condominioName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 4,
  },
  condominioAddress: {
    fontSize: 14,
    color: '#6b7280',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  hint: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#BEEE02',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
  backButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  backButtonText: {
    color: '#6b7280',
    fontSize: 16,
  },
  categoryButton: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  categoryButtonText: {
    fontSize: 16,
    color: '#202411',
  },
  arrowIcon: {
    fontSize: 24,
    color: '#202411',
    fontWeight: 'bold',
  },
  selectedCategoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#BEEE02',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#1e40af',
    marginRight: 8,
  },
  removeChip: {
    fontSize: 18,
    color: '#1e40af',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#202411',
  },
  modalClose: {
    fontSize: 28,
    color: '#6b7280',
    fontWeight: 'bold',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  categoryItemInfo: {
    flex: 1,
    marginLeft: 4,
  },
  categoryItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
    marginBottom: 4,
  },
  categoryItemDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
  modalButton: {
    backgroundColor: '#BEEE02',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 16,
  },
  modalButtonText: {
    color: '#202411',
    fontSize: 16,
    fontWeight: '700',
  },
  documentButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  documentButton: {
    flex: 1,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  documentButtonText: {
    fontSize: 14,
    color: '#202411',
    fontWeight: '600',
  },
  documentsPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
  },
  documentItem: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  documentThumbnail: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  pdfThumbnail: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  pdfText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: 'bold',
    marginTop: 4,
  },
  removeDocButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  documentHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  documentHintText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#202411',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: '#991b1b',
    fontWeight: '600',
    marginLeft: 12,
    lineHeight: 20,
  },
});
