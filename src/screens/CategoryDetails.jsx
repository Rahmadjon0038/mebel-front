import { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { fetchCategoryById } from '../utils/catalog';

const formatCurrency = (value) => {
  if (typeof value !== 'number') {
    return '—';
  }
  return `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
};

export default function CategoryDetails({ route, navigation }) {
  const { categoryId } = route.params ?? {};
  const insets = useSafeAreaInsets();

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['category', categoryId],
    queryFn: () => fetchCategoryById(categoryId),
    enabled: Boolean(categoryId),
  });

  const category = data?.data?.category;
  const products = useMemo(() => category?.products ?? [], [category]);

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top + 8 }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backButtonText}>◀ Orqaga</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={refetch} style={styles.refreshButton}>
            <Text style={styles.refreshText}>Yangilash</Text>
          </TouchableOpacity>
        </View>

        {isFetching ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#111" />
            <Text style={styles.loadingText}>Ma'lumotlar yuklanmoqda...</Text>
          </View>
        ) : isError || !category ? (
          <View style={styles.centered}>
            <Text style={styles.errorTitle}>Kategoriya topilmadi</Text>
            <Text style={styles.errorSubtitle}>Internet aloqasini tekshiring va qayta urinib ko'ring.</Text>
          </View>
        ) : (
          <>
            <View style={styles.heroCard}>
              <Text style={styles.eyebrow}>Kategoriya</Text>
              <Text style={styles.title}>{category.name}</Text>
              <Text style={styles.description}>{category.description}</Text>
              <Text style={styles.metaText}>{products.length} ta mahsulot mavjud</Text>
            </View>

            <Text style={styles.sectionTitle}>Mahsulotlar</Text>
            {products.length === 0 ? (
              <View style={styles.centered}>
                <Text style={styles.errorSubtitle}>Hozircha mahsulot qo'shilmagan.</Text>
              </View>
            ) : (
              products.map((product) => (
                <View key={product.id} style={styles.productCard}>
                  {product.image_url ? (
                    <Image source={{ uri: product.image_url }} style={styles.productImage} />
                  ) : (
                    <View style={[styles.productImage, styles.imagePlaceholder]}>
                      <Text style={styles.placeholderText}>No image</Text>
                    </View>
                  )}
                  <View style={styles.productContent}>
                    <Text style={styles.productName}>{product.name}</Text>
                    <Text style={styles.productDescription}>{product.description}</Text>
                    <Text style={styles.productPrice}>{formatCurrency(product.price)}</Text>
                    <View style={styles.chipRow}>
                      <Text style={styles.infoChip}>Omborda: {product.stock} dona</Text>
                      {product.material ? (
                        <Text style={styles.infoChip}>{product.material}</Text>
                      ) : null}
                    </View>
                    {product.dimensions ? (
                      <Text style={styles.dimensions}>O'lchami: {product.dimensions}</Text>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  container: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#111',
  },
  backButtonText: {
    fontWeight: '600',
    color: '#111',
  },
  refreshButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  refreshText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 13,
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111',
    marginTop: 6,
  },
  description: {
    fontSize: 15,
    color: '#4b5563',
    marginTop: 8,
    lineHeight: 22,
  },
  metaText: {
    marginTop: 12,
    fontSize: 14,
    color: '#111',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 12,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  productImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#e5e7eb',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 12,
    color: '#6b7280',
  },
  productContent: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 6,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111',
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  infoChip: {
    backgroundColor: '#eef2ff',
    color: '#4338ca',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '600',
    marginRight: 6,
    marginBottom: 6,
  },
  dimensions: {
    fontSize: 12,
    color: '#6b7280',
  },
  centered: {
    alignItems: 'center',
    marginVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#555',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 6,
  },
  errorSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});
