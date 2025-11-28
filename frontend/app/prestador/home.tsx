import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface User {
  id: string;
  nome: string;
  email: string;
  user_type: string;
  disponivel?: boolean;
  approval_status?: string;
}

interface Service {
  id: string;
  titulo: string;
  preco?: number;
  tempo: string;
  tipo: 'servico' | 'produto';
  ativo: boolean;
  disponivel_pedido?: boolean;
}

interface Agendamento {
  id: string;
  morador: string;
  horario: string;
  endereco: string;
}

export default function PrestadorHomeScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [disponivel, setDisponivel] = useState(false);
  const [noCondominio, setNoCondominio] = useState(false);
  const [activeTab, setActiveTab] = useState<'prestador' | 'lojista'>('prestador');
  const [planoTipo, setPlanoTipo] = useState<'prestador' | 'loja'>('prestador'); // prestador = BÁSICO, loja = PRO
  const [currentPage, setCurrentPage] = useState<'home' | 'agendamentos' | 'dashboard' | 'perfil'>('home');
  
  // Progresso do cadastro
  const [progressoCadastro, setProgressoCadastro] = useState({
    porcentagem: 0,
    completo: false,
  });

  // Serviços (buscar do backend)
  const [servicos, setServicos] = useState<Service[]>([]);

  // Agendamentos (buscar do backend)
  const [proximosAgendamentos, setProximosAgendamentos] = useState<Agendamento[]>([]);
  const [historicoAgendamentos, setHistoricoAgendamentos] = useState<Agendamento[]>([]);
  
  // Posts (buscar do backend)
  const [posts, setPosts] = useState<any[]>([]);
  
  // Galeria de fotos
  const [galeria, setGaleria] = useState<any[]>([]);

  useEffect(() => {
    loadUserData();
    loadServicos();
    loadAgendamentos();
    loadProgressoCadastro();
    loadPosts();
    loadGaleria();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      const tipoEscolhido = await AsyncStorage.getItem('tipoEscolhido');
      const token = await AsyncStorage.getItem('token');
      
      console.log('🔍 LoadUserData - User exists:', !!userData);
      console.log('🔍 LoadUserData - Token exists:', !!token);
      console.log('🔍 LoadUserData - Tipo escolhido:', tipoEscolhido);
      
      if (!token) {
        Alert.alert(
          'Sessão Expirada',
          'Você precisa fazer login novamente.',
          [
            {
              text: 'Fazer Login',
              onPress: () => router.replace('/'),
            },
          ]
        );
        return;
      }
      
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setDisponivel(parsedUser.disponivel || false);
        setNoCondominio(parsedUser.no_condominio || false);
      }
      
      // Determinar o plano: 'prestador' = BÁSICO, 'loja' = PRO
      if (tipoEscolhido === 'loja') {
        setPlanoTipo('loja');
      } else {
        setPlanoTipo('prestador');
      }
    } catch (error) {
      console.error('❌ Erro ao carregar dados do usuário:', error);
      Alert.alert('Erro', 'Falha ao carregar dados. Faça login novamente.');
    }
  };

  const loadServicos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setServicos(data.map((s: any) => ({
          id: s.id,
          titulo: s.titulo,
          preco: s.preco,
          tempo: s.tempo_estimado || '',
          tipo: s.tipo || 'servico',
          ativo: s.ativo,
          disponivel_pedido: s.disponivel_pedido || false,
        })));
      }
    } catch (error) {
      console.error('Erro ao carregar serviços:', error);
    }
  };

  const loadAgendamentos = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      
      // Buscar próximos agendamentos (pendentes e confirmados)
      const proximos = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=pendente`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (proximos.ok) {
        const data = await proximos.json();
        setProximosAgendamentos(data.slice(0, 3).map((a: any) => ({
          id: a.id,
          morador: a.morador_nome,
          horario: a.horario,
          endereco: a.endereco,
        })));
      }

      // Buscar histórico (concluídos)
      const historico = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/agendamentos/prestador?status=concluido`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (historico.ok) {
        const data = await historico.json();
        setHistoricoAgendamentos(data.slice(0, 3).map((a: any) => ({
          id: a.id,
          morador: a.morador_nome,
          horario: a.horario,
          endereco: a.endereco,
        })));
      }
    } catch (error) {
      console.error('Erro ao carregar agendamentos:', error);
    }
  };

  const loadProgressoCadastro = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/progresso-cadastro`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setProgressoCadastro({
          porcentagem: data.porcentagem,
          completo: data.completo,
        });
        
        // Se não está completo, mostrar o que falta
        if (data.porcentagem < 100 && data.faltando && data.faltando.length > 0) {
          console.log('📋 Campos faltando para completar o perfil:', data.faltando);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar progresso:', error);
    }
  };

  const loadPosts = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/posts`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setPosts(data);
      }
    } catch (error) {
      console.error('Erro ao carregar posts:', error);
    }
  };

  const loadGaleria = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/galeria`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setGaleria(data);
      }
    } catch (error) {
      console.error('Erro ao carregar galeria:', error);
    }
  };

  const handleDeletePost = async (postId: string) => {
    console.log('🗑️ handleDeletePost chamado com ID:', postId);
    Alert.alert(
      'Deletar Post',
      'Tem certeza que deseja deletar este post completo?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Deletar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              console.log('🗑️ Deletando post, token:', token ? 'existe' : 'null');
              
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/posts/${postId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              console.log('🗑️ Response status:', response.status);

              if (response.ok) {
                await loadPosts();
                Alert.alert('Sucesso', 'Post deletado com sucesso!');
              } else {
                const error = await response.text();
                console.error('❌ Erro na resposta:', error);
                Alert.alert('Erro', `Não foi possível deletar: ${error}`);
              }
            } catch (error) {
              console.error('❌ Erro ao deletar post:', error);
              Alert.alert('Erro', 'Não foi possível deletar o post');
            }
          },
        },
      ]
    );
  };

  const handleDeleteGaleria = async (fotoId: string) => {
    console.log('🗑️ handleDeleteGaleria chamado com ID:', fotoId);
    Alert.alert(
      'Deletar Foto',
      'Tem certeza que deseja deletar esta foto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Deletar',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              console.log('🗑️ Deletando foto, token:', token ? 'existe' : 'null');
              
              const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/galeria/${fotoId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` },
              });

              console.log('🗑️ Response status:', response.status);

              if (response.ok) {
                await loadGaleria();
                Alert.alert('Sucesso', 'Foto deletada com sucesso!');
              } else {
                const error = await response.text();
                console.error('❌ Erro na resposta:', error);
                Alert.alert('Erro', `Não foi possível deletar: ${error}`);
              }
            } catch (error) {
              console.error('❌ Erro ao deletar foto:', error);
              Alert.alert('Erro', 'Não foi possível deletar a foto');
            }
          },
        },
      ]
    );
  };

  const handleToggleDisponibilidade = async (value: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('🔍 Toggle Disponibilidade - Token:', token ? 'exists' : 'null');
      console.log('🔍 Toggle Disponibilidade - URL:', `${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/toggle-disponibilidade`);
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/toggle-disponibilidade`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      console.log('🔍 Toggle Disponibilidade - Status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Toggle Disponibilidade - Success:', data);
        setDisponivel(data.disponivel);
        
        // Atualizar AsyncStorage
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          user.disponivel = data.disponivel;
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }
      } else {
        const errorText = await response.text();
        console.error('❌ Toggle Disponibilidade - Error:', response.status, errorText);
        setDisponivel(!value);
        Alert.alert('Erro', `Não foi possível atualizar: ${errorText}`);
      }
    } catch (error) {
      console.error('❌ Toggle Disponibilidade - Exception:', error);
      setDisponivel(!value);
      Alert.alert('Erro', 'Falha na conexão');
    }
  };

  const handleToggleNoCondominio = async (value: boolean) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/toggle-no-condominio`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setNoCondominio(data.no_condominio);
        
        // Atualizar AsyncStorage
        const userData = await AsyncStorage.getItem('user');
        if (userData) {
          const user = JSON.parse(userData);
          user.no_condominio = data.no_condominio;
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }
      } else {
        setNoCondominio(!value);
      }
    } catch (error) {
      console.error('Erro ao alterar status no condomínio:', error);
      setNoCondominio(!value);
    }
  };

  const handleTabPress = (tab: 'prestador' | 'lojista') => {
    if (tab === 'lojista' && planoTipo === 'prestador') {
      Alert.alert(
        'Recurso PRO',
        'A funcionalidade de Lojista está disponível apenas no plano PRO.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Ver Planos', onPress: () => router.push('/prestador/assinatura') }
        ]
      );
    } else {
      setActiveTab(tab);
    }
  };

  const handleProFeaturePress = () => {
    Alert.alert(
      '🔒 Recurso PRO',
      'Faça upgrade para o plano PRO e desbloqueie este recurso!',
      [
        { text: 'Agora Não', style: 'cancel' },
        { text: 'Fazer Upgrade', onPress: () => router.push('/prestador/assinatura') }
      ]
    );
  };

  const handleNavigation = (page: 'home' | 'agendamentos' | 'dashboard' | 'perfil') => {
    if (page === 'dashboard' && planoTipo === 'prestador') {
      Alert.alert(
        'Recurso PRO',
        'O Dashboard está disponível apenas no Plano PRO',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Fazer Upgrade', onPress: () => router.push('/prestador/assinatura') },
        ]
      );
      return;
    }

    if (page === 'agendamentos' && planoTipo === 'prestador') {
      Alert.alert(
        'Recurso PRO',
        'O Sistema de Agendamentos está disponível apenas no Plano PRO',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Fazer Upgrade', onPress: () => router.push('/prestador/assinatura') },
        ]
      );
      return;
    }
    
    if (page === 'home') {
      // Já estamos na home, apenas scroll to top se quiser
    } else if (page === 'perfil') {
      router.push('/prestador/perfil');
    } else if (page === 'agendamentos') {
      router.push('/prestador/agendamentos');
    } else if (page === 'dashboard') {
      router.push('/prestador/dashboard');
    }
    // Outras navegações podem ser implementadas aqui
  };

  const handleEditServico = (servicoId: string) => {
    router.push(`/prestador/oferta-form?id=${servicoId}`);
  };

  const handleToggleServico = async (servicoId: string) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos/${servicoId}/toggle-ativo`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        // Recarregar serviços
        await loadServicos();
        Alert.alert('Sucesso', 'Status do serviço atualizado');
      }
    } catch (error) {
      console.error('Erro ao toggle serviço:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o serviço');
    }
  };

  const handleAddServico = () => {
    router.push('/prestador/oferta-form');
  };

  const handleTogglePedido = async (servicoId: string) => {
    if (!isPro) {
      handleProFeaturePress();
      return;
    }

    try {
      const token = await AsyncStorage.getItem('token');
      const servico = servicos.find(s => s.id === servicoId);
      
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/servicos/${servicoId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          disponivel_pedido: !servico?.disponivel_pedido,
        }),
      });

      if (response.ok) {
        await loadServicos();
      }
    } catch (error) {
      console.error('Erro ao toggle pedido:', error);
      Alert.alert('Erro', 'Não foi possível atualizar');
    }
  };

  const isPro = planoTipo === 'loja';

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>OLÁ, {user?.nome?.toUpperCase() || 'FULANO'}</Text>
          <TouchableOpacity onPress={() => router.push('/prestador/assinatura')}>
            <Ionicons name="log-out-outline" size={24} color="#202411" />
          </TouchableOpacity>
        </View>

        {/* Toggles */}
        <View style={styles.togglesContainer}>
          <View style={styles.toggleCard}>
            <Text style={styles.toggleLabel}>DISPONÍVEL</Text>
            <Switch
              value={disponivel}
              onValueChange={handleToggleDisponibilidade}
              trackColor={{ false: '#E5E7EB', true: '#BEEE02' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.toggleCard}>
            <Text style={styles.toggleLabel}>ESTOU NO CONDOMÍNIO</Text>
            <Switch
              value={noCondominio}
              onValueChange={handleToggleNoCondominio}
              trackColor={{ false: '#E5E7EB', true: '#BEEE02' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Barra de Progresso do Cadastro */}
        {!progressoCadastro.completo && (
          <TouchableOpacity 
            style={styles.progressContainer}
            onPress={() => router.push('/prestador/editar-cadastro')}
            activeOpacity={0.8}
          >
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Complete seu cadastro</Text>
              <Text style={styles.progressPercentage}>{progressoCadastro.porcentagem}%</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBarFill, { width: `${progressoCadastro.porcentagem}%` }]} />
            </View>
            <View style={styles.progressFooter}>
              <Text style={styles.progressHint}>
                Preencha todos os dados para aparecer nas buscas
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#6B7280" />
            </View>
          </TouchableOpacity>
        )}

        {/* Cards de Ofertas - Carrossel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>OFERTAS</Text>
          {servicos.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/prestador/ofertas-list')}>
              <Text style={styles.verTodosLink}>VER TUDO</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {servicos.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="construct-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhuma oferta cadastrada</Text>
            <Text style={styles.emptyStateHint}>
              Comece adicionando suas primeiras ofertas
            </Text>
          </View>
        ) : (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.carouselContainer}
            contentContainerStyle={styles.carouselContent}
          >
            {servicos.map((servico) => (
              <View key={servico.id} style={[styles.carouselCard, !servico.ativo && styles.serviceCardInactive]}>
                <Text style={styles.serviceTitle}>{servico.titulo}</Text>
                {servico.preco && (
                  <Text style={styles.servicePrice}>R$ {servico.preco.toFixed(2)}</Text>
                )}
                {!servico.preco && (
                  <Text style={styles.servicePlaceholder}>Preço opcional</Text>
                )}
                <Text style={styles.serviceTime}>{servico.tempo}</Text>
                {!servico.ativo && (
                  <Text style={styles.inactiveLabel}>Desativado</Text>
                )}
                
                {/* Toggle Disponibilizar para Pedido - Apenas Produtos */}
                {servico.tipo === 'produto' && (
                  <View style={[styles.togglePedidoContainer, !isPro && styles.togglePedidoDisabled]}>
                    <Text style={[styles.togglePedidoLabel, !isPro && styles.togglePedidoLabelDisabled]}>
                      Disponível para Pedido
                    </Text>
                    <Switch
                      value={servico.disponivel_pedido}
                      onValueChange={() => handleTogglePedido(servico.id!)}
                      trackColor={{ false: '#E5E7EB', true: '#BEEE02' }}
                      thumbColor="#FFFFFF"
                      disabled={!isPro}
                    />
                  </View>
                )}
                
                <View style={styles.serviceActions}>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => handleEditServico(servico.id!)}
                  >
                    <Text style={styles.serviceButtonText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.serviceButton}
                    onPress={() => handleToggleServico(servico.id!)}
                  >
                    <Text style={styles.serviceButtonText}>
                      {servico.ativo ? 'Desativar' : 'Ativar'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Botão Adicionar Ofertas */}
        <TouchableOpacity style={styles.addServiceButton} onPress={handleAddServico}>
          <Text style={styles.addServiceButtonText}>ADICIONAR OFERTAS</Text>
        </TouchableOpacity>

        {/* Seção de Posts (Novidades) - Carrossel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>POSTS (Novidades)</Text>
          {posts.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/prestador/posts-list')}>
              <Text style={styles.verTodosLink}>VER TUDO</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {posts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="newspaper-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhum post publicado</Text>
            <Text style={styles.emptyStateHint}>
              Compartilhe novidades, promoções e conteúdos
            </Text>
          </View>
        ) : (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.carouselContainer}
            contentContainerStyle={styles.carouselContent}
          >
            {posts.map((post) => (
              <View key={post.id} style={styles.postCarouselCard}>
                <Image 
                  source={{ uri: post.imagem }} 
                  style={styles.postImage}
                  resizeMode="cover"
                />
                <View style={styles.postContent}>
                  <Text style={styles.postDescription} numberOfLines={3}>
                    {post.descricao}
                  </Text>
                  <View style={styles.postActions}>
                    <TouchableOpacity 
                      style={styles.postButton}
                      onPress={() => router.push(`/prestador/post-form?id=${post.id}`)}
                    >
                      <Ionicons name="create-outline" size={16} color="#202411" />
                      <Text style={styles.postButtonText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.postButton}
                      onPress={() => handleDeletePost(post.id)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#EF4444" />
                      <Text style={[styles.postButtonText, { color: '#EF4444' }]}>Deletar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Botão Adicionar Post */}
        <TouchableOpacity 
          style={styles.addServiceButton} 
          onPress={() => router.push('/prestador/post-form')}
        >
          <Text style={styles.addServiceButtonText}>ADICIONAR POST</Text>
        </TouchableOpacity>

        {/* Seção de Galeria - Carrossel */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>GALERIA</Text>
          {galeria.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/prestador/galeria-list')}>
              <Text style={styles.verTodosLink}>VER TUDO</Text>
            </TouchableOpacity>
          )}
        </View>
        
        {galeria.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="images-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>Nenhuma foto na galeria</Text>
            <Text style={styles.emptyStateHint}>
              Mostre seu trabalho com fotos de qualidade
            </Text>
          </View>
        ) : (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.carouselContainer}
            contentContainerStyle={styles.carouselContent}
          >
            {galeria.map((foto) => (
              <View key={foto.id} style={styles.galeriaCarouselCard}>
                <Image 
                  source={{ uri: foto.imagem }} 
                  style={styles.galeriaImage}
                  resizeMode="cover"
                />
                {foto.legenda && (
                  <View style={styles.galeriaLegendaContainer}>
                    <Text style={styles.galeriaLegenda} numberOfLines={2}>
                      {foto.legenda}
                    </Text>
                  </View>
                )}
                <TouchableOpacity 
                  style={styles.galeriaDeleteButton}
                  onPress={() => handleDeleteGaleria(foto.id)}
                >
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Botão Adicionar Foto à Galeria */}
        <TouchableOpacity 
          style={styles.addServiceButton} 
          onPress={() => router.push('/prestador/galeria-form')}
        >
          <Text style={styles.addServiceButtonText}>ADICIONAR FOTO</Text>
        </TouchableOpacity>

        {/* Botão Agendamentos - PRO */}
        <TouchableOpacity
          style={[
            styles.agendaButton,
            planoTipo === 'prestador' && styles.agendaButtonDisabled
          ]}
          onPress={() => {
            if (planoTipo === 'loja') {
              router.push('/prestador/configurar-agenda');
            } else {
              handleProFeaturePress();
            }
          }}
        >
          <Ionicons 
            name={planoTipo === 'prestador' ? 'lock-closed' : 'calendar'} 
            size={20} 
            color={planoTipo === 'prestador' ? '#9CA3AF' : '#202411'} 
            style={styles.agendaIcon} 
          />
          <Text style={[
            styles.agendaButtonText,
            planoTipo === 'prestador' && styles.agendaButtonTextDisabled
          ]}>
            SISTEMA DE AGENDAMENTOS {planoTipo === 'prestador' && '(PRO)'}
          </Text>
        </TouchableOpacity>

        {/* Botão Meus Pedidos - PRO */}
        <TouchableOpacity
          style={[
            styles.agendaButton,
            planoTipo === 'prestador' && styles.agendaButtonDisabled
          ]}
          onPress={() => {
            if (planoTipo === 'loja') {
              router.push('/prestador/meus-pedidos');
            } else {
              handleProFeaturePress();
            }
          }}
        >
          <Ionicons 
            name={planoTipo === 'prestador' ? 'lock-closed' : 'cart'} 
            size={20} 
            color={planoTipo === 'prestador' ? '#9CA3AF' : '#202411'} 
            style={styles.agendaIcon} 
          />
          <Text style={[
            styles.agendaButtonText,
            planoTipo === 'prestador' && styles.agendaButtonTextDisabled
          ]}>
            MEUS PEDIDOS {planoTipo === 'prestador' && '(PRO)'}
          </Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Barra de Navegação Inferior */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation('home')}
        >
          <Ionicons
            name={currentPage === 'home' ? 'home' : 'home-outline'}
            size={24}
            color={currentPage === 'home' ? '#BEEE02' : '#202411'}
          />
          <Text style={[styles.navText, currentPage === 'home' && styles.navTextActive]}>
            HOME
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation('agendamentos')}
        >
          <Ionicons
            name={currentPage === 'agendamentos' ? 'calendar' : 'calendar-outline'}
            size={24}
            color={currentPage === 'agendamentos' ? '#BEEE02' : '#202411'}
          />
          <Text style={[styles.navText, currentPage === 'agendamentos' && styles.navTextActive]}>
            AGENDAMENTOS
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, !isPro && styles.navItemDisabled]}
          onPress={() => handleNavigation('dashboard')}
        >
          <Ionicons
            name={currentPage === 'dashboard' ? 'stats-chart' : 'stats-chart-outline'}
            size={24}
            color={!isPro ? '#9CA3AF' : currentPage === 'dashboard' ? '#BEEE02' : '#202411'}
          />
          <Text style={[
            styles.navText,
            currentPage === 'dashboard' && styles.navTextActive,
            !isPro && styles.navTextDisabled
          ]}>
            DASHBOARD
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => handleNavigation('perfil')}
        >
          <Ionicons
            name={currentPage === 'perfil' ? 'person' : 'person-outline'}
            size={24}
            color={currentPage === 'perfil' ? '#BEEE02' : '#202411'}
          />
          <Text style={[styles.navText, currentPage === 'perfil' && styles.navTextActive]}>
            PERFIL
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
  },
  greeting: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
  },
  togglesContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  toggleCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#202411',
    textAlign: 'center',
  },
  progressContainer: {
    marginHorizontal: 24,
    marginTop: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: '700',
    color: '#BEEE02',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#BEEE02',
    borderRadius: 4,
  },
  progressFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressHint: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  tab: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    gap: 8,
  },
  tabActive: {
    backgroundColor: '#BEEE02',
    borderColor: '#BEEE02',
  },
  tabDisabled: {
    opacity: 0.5,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  tabTextActive: {
    color: '#202411',
  },
  tabTextDisabled: {
    color: '#9CA3AF',
  },
  lockIcon: {
    marginLeft: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  verTodosLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#BEEE02',
  },
  carouselContainer: {
    marginBottom: 16,
  },
  carouselContent: {
    paddingHorizontal: 24,
    gap: 16,
  },
  carouselCard: {
    width: 280,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 180,
  },
  serviceCardInactive: {
    opacity: 0.6,
    backgroundColor: '#F3F4F6',
  },
  inactiveLabel: {
    fontSize: 10,
    color: '#EF4444',
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
  },
  emptyStateHint: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 8,
  },
  togglePedidoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  togglePedidoDisabled: {
    opacity: 0.4,
  },
  togglePedidoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#202411',
    flex: 1,
  },
  togglePedidoLabelDisabled: {
    color: '#9CA3AF',
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 8,
  },
  servicePrice: {
    fontSize: 13,
    color: '#202411',
    fontWeight: '600',
    marginBottom: 4,
  },
  servicePlaceholder: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
    fontStyle: 'italic',
  },
  serviceTime: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 16,
  },
  serviceActions: {
    flexDirection: 'column',
    gap: 8,
  },
  serviceButton: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  serviceButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#202411',
  },
  addServiceButton: {
    marginHorizontal: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  addServiceButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginHorizontal: 24,
    marginTop: 24,
    marginBottom: 16,
  },
  postCarouselCard: {
    width: 280,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  postImage: {
    width: 280,
    height: 280,
  },
  postContent: {
    padding: 12,
  },
  postDescription: {
    fontSize: 13,
    color: '#202411',
    lineHeight: 18,
    marginBottom: 12,
  },
  postActions: {
    flexDirection: 'row',
    gap: 8,
  },
  postButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  postButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#202411',
  },
  agendaButton: {
    marginHorizontal: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  agendaButtonDisabled: {
    opacity: 0.4,
    backgroundColor: '#F3F4F6',
  },
  agendaIcon: {
    marginRight: 8,
  },
  agendaButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  agendaButtonTextDisabled: {
    color: '#9CA3AF',
  },
  agendamentoCard: {
    marginHorizontal: 24,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardDisabled: {
    opacity: 0.4,
    backgroundColor: '#F3F4F6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#202411',
  },
  cardTitleDisabled: {
    color: '#9CA3AF',
  },
  agendamentoText: {
    fontSize: 13,
    color: '#202411',
    marginBottom: 8,
  },
  verTodosText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#202411',
    marginTop: 8,
  },
  proMessage: {
    fontSize: 13,
    color: '#6B7280',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  navItemDisabled: {
    opacity: 0.5,
  },
  navText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#202411',
  },
  navTextActive: {
    color: '#BEEE02',
  },
  navTextDisabled: {
    color: '#9CA3AF',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
    marginHorizontal: 24,
    marginBottom: 16,
    marginTop: 8,
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  postCard: {
    width: '31%',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  postImage: {
    width: '100%',
    height: 80,
    backgroundColor: '#E5E7EB',
  },
  postContent: {
    padding: 12,
  },
  postDescription: {
    fontSize: 12,
    color: '#202411',
    marginBottom: 12,
    lineHeight: 16,
  },
  postActions: {
    flexDirection: 'row',
    gap: 8,
  },
  postButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  postButtonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#202411',
  },
  galeriaCarouselCard: {
    width: 280,
    height: 280,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
  },
  galeriaImage: {
    width: 280,
    height: 280,
  },
  galeriaLegendaContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 8,
  },
  galeriaLegenda: {
    fontSize: 11,
    color: '#FFFFFF',
    lineHeight: 14,
  },
  galeriaDeleteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});
