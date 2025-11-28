import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image, RefreshControl, Dimensions, TextInput, Modal, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');

interface Prestador {
  id: string;
  nome: string;
  nome_negocio: string;
  foto_capa?: string;
  foto_perfil?: string;
  descricao_negocio?: string;
  category_ids: string[];
  no_condominio: boolean;
  is_morador: boolean;
  media_avaliacoes: number;
  total_avaliacoes: number;
  ofertas: any[];
}

interface Categoria {
  id: string;
  nome: string;
  icone: string;
}

export default function MoradorHomeScreen() {
  const router = useRouter();
  const [prestadores, setPrestadores] = useState<Prestador[]>([]);
  const [prestadoresFiltrados, setPrestadoresFiltrados] = useState<Prestador[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [tipoFiltro, setTipoFiltro] = useState<'produto' | 'servico'>('servico');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menuVisible, setMenuVisible] = useState(false);

  useEffect(() => {
    loadCategorias();
    loadPrestadores();
  }, []);

  useEffect(() => {
    loadPrestadores();
  }, [tipoFiltro, categoriaFiltro]);

  useEffect(() => {
    filterPrestadores();
  }, [prestadores, searchQuery]);

  const loadCategorias = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/service-categories`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCategorias(data);
      }
    } catch (error) {
      console.error('Erro ao carregar categorias:', error);
    }
  };

  const loadPrestadores = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      
      let url = `${EXPO_PUBLIC_BACKEND_URL}/api/prestadores/marketplace?tipo=${tipoFiltro}`;
      if (categoriaFiltro) {
        url += `&categoria_id=${categoriaFiltro}`;
      }
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setPrestadores(data);
        setPrestadoresFiltrados(data);
      }
    } catch (error) {
      console.error('Erro ao carregar prestadores:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPrestadores = () => {
    if (!searchQuery.trim()) {
      setPrestadoresFiltrados(prestadores);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const filtered = prestadores.filter(prestador => {
      // Buscar por nome do prestador
      const nomeMatch = prestador.nome.toLowerCase().includes(query);
      
      // Buscar por nome do negócio
      const negocioMatch = prestador.nome_negocio?.toLowerCase().includes(query);
      
      // Buscar por descrição do negócio
      const descricaoMatch = prestador.descricao_negocio?.toLowerCase().includes(query);
      
      // Buscar por produtos/serviços nas ofertas
      const ofertasMatch = prestador.ofertas.some(oferta => 
        oferta.nome?.toLowerCase().includes(query) ||
        oferta.descricao?.toLowerCase().includes(query)
      );

      return nomeMatch || negocioMatch || descricaoMatch || ofertasMatch;
    });

    setPrestadoresFiltrados(filtered);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrestadores();
    setRefreshing(false);
  };

  const renderStars = (media: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= media ? 'star' : i - 0.5 <= media ? 'star-half' : 'star-outline'}
          size={14}
          color="#FFB800"
        />
      );
    }
    return stars;
  };

  const renderPrestadorCard = (prestador: Prestador) => {
    // Pegar primeira oferta para subcategoria
    const primeiraOferta = prestador.ofertas[0];
    const categoria = categorias.find(c => c.id === primeiraOferta?.categoria_id);

    return (
      <TouchableOpacity
        key={prestador.id}
        style={styles.card}
        onPress={() => router.push(`/prestador/perfil-publico?id=${prestador.id}` as any)}
      >
        {/* Imagem de Capa */}
        <View style={styles.cardImageContainer}>
          {prestador.foto_capa ? (
            <Image
              source={{ uri: prestador.foto_capa }}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.cardImage, styles.placeholderImage]}>
              <Ionicons name="image-outline" size={40} color="#9CA3AF" />
            </View>
          )}
          
          {/* Tag Morador/Externo */}
          <View style={[styles.tag, prestador.is_morador ? styles.tagMorador : styles.tagExterno]}>
            <Text style={[styles.tagText, !prestador.is_morador && styles.tagTextExterno]}>
              {prestador.is_morador ? 'Morador' : 'Externo'}
            </Text>
          </View>

          {/* Status "No Condomínio" */}
          {prestador.no_condominio && (
            <View style={styles.statusTag}>
              <Ionicons name="checkmark-circle" size={12} color="#FFFFFF" />
              <Text style={styles.statusText}>No condomínio agora</Text>
            </View>
          )}
        </View>

        {/* Conteúdo do Card */}
        <View style={styles.cardContent}>
          {/* Nome do Negócio */}
          <Text style={styles.cardTitle} numberOfLines={1}>
            {prestador.nome_negocio || prestador.nome}
          </Text>

          {/* Subcategoria */}
          {categoria && (
            <Text style={styles.cardSubtitle} numberOfLines={1}>
              {categoria.nome}
            </Text>
          )}

          {/* Avaliações */}
          <View style={styles.cardRating}>
            <View style={styles.starsContainer}>
              {renderStars(prestador.media_avaliacoes)}
            </View>
            <Text style={styles.ratingText}>
              {prestador.media_avaliacoes.toFixed(1)} ({prestador.total_avaliacoes})
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const handleLogout = async () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            router.replace('/');
          }
        }
      ]
    );
  };

  const menuItems = [
    { icon: 'home', label: 'Início', route: '/morador/home' },
    { icon: 'cart', label: 'Carrinho', route: '/morador/carrinho' },
    { icon: 'receipt', label: 'Meus Pedidos', route: '/morador/meus-pedidos' },
    { icon: 'calendar', label: 'Agendamentos', route: '/morador/meus-agendamentos' },
    { icon: 'notifications', label: 'Notificações', route: '/morador/notificacoes' },
    { icon: 'person', label: 'Perfil', route: '/morador/perfil' },
    { icon: 'log-out', label: 'Sair', action: handleLogout },
  ];

  return (
    <View style={styles.container}>
      {/* Header com Logo e Menu Hambúrguer */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setMenuVisible(true)}
        >
          <Ionicons name="menu" size={28} color="#202411" />
        </TouchableOpacity>
        
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>Service Condos</Text>
        </View>
        
        <View style={{ width: 40 }} />
      </View>

      {/* Menu Lateral (Modal) */}
      <Modal
        visible={menuVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={() => setMenuVisible(false)}
          />
          
          <View style={styles.menuContainer}>
            {/* Header do Menu */}
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Menu</Text>
              <TouchableOpacity onPress={() => setMenuVisible(false)}>
                <Ionicons name="close" size={28} color="#202411" />
              </TouchableOpacity>
            </View>

            {/* Itens do Menu */}
            <ScrollView style={styles.menuItems} showsVerticalScrollIndicator={false}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuVisible(false);
                    if (item.action) {
                      item.action();
                    } else if (item.route) {
                      router.push(item.route as any);
                    }
                  }}
                >
                  <Ionicons name={item.icon as any} size={24} color="#202411" />
                  <Text style={styles.menuItemText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Campo de Busca */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search-outline" size={20} color="#6B7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar prestadores, serviços ou produtos..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Ionicons name="close-circle" size={20} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filtros de Tipo: Serviços / Produtos / Desapego */}
      <View style={styles.tipoFiltrosContainer}>
        <TouchableOpacity
          style={[styles.tipoButton, tipoFiltro === 'servico' && styles.tipoButtonActive]}
          onPress={() => setTipoFiltro('servico')}
        >
          <Text style={[styles.tipoButtonText, tipoFiltro === 'servico' && styles.tipoButtonTextActive]}>
            Serviços
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tipoButton, tipoFiltro === 'produto' && styles.tipoButtonActive]}
          onPress={() => setTipoFiltro('produto')}
        >
          <Text style={[styles.tipoButtonText, tipoFiltro === 'produto' && styles.tipoButtonTextActive]}>
            Produtos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.desapegoButton}
          onPress={() => router.push('/morador/marketplace' as any)}
        >
          <Text style={styles.desapegoButtonText}>
            Desapego
          </Text>
        </TouchableOpacity>
      </View>

      {/* Filtros de Categoria - Scroll Horizontal */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriasFiltros}
        contentContainerStyle={styles.categoriasFiltrosContent}
      >
        {/* Botão "Todos" */}
        <TouchableOpacity
          style={[styles.categoriaChip, categoriaFiltro === '' && styles.categoriaChipActive]}
          onPress={() => setCategoriaFiltro('')}
        >
          <Text style={[styles.categoriaChipText, categoriaFiltro === '' && styles.categoriaChipTextActive]}>
            Todos
          </Text>
        </TouchableOpacity>

        {categorias.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.categoriaChip, categoriaFiltro === cat.id && styles.categoriaChipActive]}
            onPress={() => setCategoriaFiltro(cat.id)}
          >
            <Text style={[styles.categoriaChipText, categoriaFiltro === cat.id && styles.categoriaChipTextActive]}>
              {cat.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Lista de Prestadores */}
      <ScrollView
        style={styles.prestadoresList}
        contentContainerStyle={styles.prestadoresListContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Carregando...</Text>
          </View>
        ) : prestadoresFiltrados.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'Nenhum resultado encontrado' : 'Nenhum prestador encontrado'}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery 
                ? 'Tente buscar por outros termos ou ajustar os filtros'
                : 'Tente ajustar os filtros ou volte mais tarde'
              }
            </Text>
          </View>
        ) : (
          prestadoresFiltrados.map(renderPrestadorCard)
        )}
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
    backgroundColor: '#BEEE02',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    flex: 1,
  },
  logoText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
  },
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  menuContainer: {
    width: width * 0.75,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  menuTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#202411',
  },
  menuItems: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#202411',
  },
  searchContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#202411',
    paddingVertical: 0,
  },
  clearButton: {
    marginLeft: 8,
    padding: 4,
  },
  tipoFiltrosContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 20,
    gap: 12,
  },
  tipoButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  tipoButtonActive: {
    backgroundColor: '#202411',
    borderColor: '#202411',
  },
  tipoButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6B7280',
  },
  tipoButtonTextActive: {
    color: '#BEEE02',
  },
  desapegoButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#BEEE02',
    borderWidth: 2,
    borderColor: '#BEEE02',
    alignItems: 'center',
  },
  desapegoButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#202411',
  },
  categoriasFiltros: {
    maxHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  categoriasFiltrosContent: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    gap: 8,
  },
  categoriaChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginRight: 8,
  },
  categoriaChipActive: {
    backgroundColor: '#202411',
    borderColor: '#202411',
  },
  categoriaChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  categoriaChipTextActive: {
    color: '#BEEE02',
  },
  prestadoresList: {
    flex: 1,
  },
  prestadoresListContent: {
    padding: 24,
    gap: 16,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 16,
  },
  cardImageContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tag: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tagMorador: {
    backgroundColor: '#10B981',
  },
  tagExterno: {
    backgroundColor: '#FFFFFF',
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tagTextExterno: {
    color: '#202411',
  },
  statusTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#BEEE02',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#202411',
  },
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  cardRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  ratingText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#202411',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
    textAlign: 'center',
  },
});
