import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ItemCarrinho {
  produto_id: string;
  nome: string;
  preco: number;
  quantidade: number;
  foto?: string;
  loja_id: string;
  loja_nome: string;
}

interface CarrinhoContextType {
  itens: ItemCarrinho[];
  adicionarItem: (item: Omit<ItemCarrinho, 'quantidade'>) => void;
  removerItem: (produto_id: string) => void;
  aumentarQuantidade: (produto_id: string) => void;
  diminuirQuantidade: (produto_id: string) => void;
  limparCarrinho: () => void;
  getTotalItens: () => number;
  getTotalValor: () => number;
  getLojaId: () => string | null;
}

const CarrinhoContext = createContext<CarrinhoContextType | undefined>(undefined);

export function CarrinhoProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);

  const adicionarItem = (item: Omit<ItemCarrinho, 'quantidade'>) => {
    setItens((prevItens) => {
      // Verificar se já tem itens de outra loja
      if (prevItens.length > 0 && prevItens[0].loja_id !== item.loja_id) {
        // Limpar carrinho se for de outra loja
        return [{ ...item, quantidade: 1 }];
      }

      // Verificar se o produto já está no carrinho
      const itemExistente = prevItens.find((i) => i.produto_id === item.produto_id);
      
      if (itemExistente) {
        return prevItens.map((i) =>
          i.produto_id === item.produto_id
            ? { ...i, quantidade: i.quantidade + 1 }
            : i
        );
      }

      return [...prevItens, { ...item, quantidade: 1 }];
    });
  };

  const removerItem = (produto_id: string) => {
    setItens((prevItens) => prevItens.filter((i) => i.produto_id !== produto_id));
  };

  const aumentarQuantidade = (produto_id: string) => {
    setItens((prevItens) =>
      prevItens.map((i) =>
        i.produto_id === produto_id ? { ...i, quantidade: i.quantidade + 1 } : i
      )
    );
  };

  const diminuirQuantidade = (produto_id: string) => {
    setItens((prevItens) =>
      prevItens.map((i) =>
        i.produto_id === produto_id && i.quantidade > 1
          ? { ...i, quantidade: i.quantidade - 1 }
          : i
      )
    );
  };

  const limparCarrinho = () => {
    setItens([]);
  };

  const getTotalItens = () => {
    return itens.reduce((total, item) => total + item.quantidade, 0);
  };

  const getTotalValor = () => {
    return itens.reduce((total, item) => total + item.preco * item.quantidade, 0);
  };

  const getLojaId = () => {
    return itens.length > 0 ? itens[0].loja_id : null;
  };

  return (
    <CarrinhoContext.Provider
      value={{
        itens,
        adicionarItem,
        removerItem,
        aumentarQuantidade,
        diminuirQuantidade,
        limparCarrinho,
        getTotalItens,
        getTotalValor,
        getLojaId,
      }}
    >
      {children}
    </CarrinhoContext.Provider>
  );
}

export function useCarrinho() {
  const context = useContext(CarrinhoContext);
  if (!context) {
    throw new Error('useCarrinho must be used within CarrinhoProvider');
  }
  return context;
}