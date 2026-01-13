import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/Auth';
import { fetchCategories, fetchProducts, createOrder } from '../utils/catalog';

const { width } = Dimensions.get('window');
const CATEGORY_CARD_SIZE = (width - 48) / 4;
const PRODUCT_CARD_WIDTH = (width - 48) / 2;

const categoryColors = [
    '#FFE4E1', '#E0F7FA', '#FFF3E0', '#E8F5E9',
    '#FCE4EC', '#E3F2FD', '#FFF8E1', '#F3E5F5',
];

export default function Home({ navigation }) {
    const { logout, isAuthenticated, user, token } = useAuth();

    const [orderModalVisible, setOrderModalVisible] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [orderForm, setOrderForm] = useState({
        deliveryAddress: '',
        note: '',
        quantity: 1,
    });
    const [submittingOrder, setSubmittingOrder] = useState(false);

    const { data: categoriesData, isFetching: isCategoriesFetching } = useQuery({
        queryKey: ['categories'],
        queryFn: fetchCategories,
    });

    const { data: productsData, isFetching: isProductsFetching } = useQuery({
        queryKey: ['products'],
        queryFn: fetchProducts,
    });

    const categories = categoriesData?.data?.categories ?? [];
    const products = productsData?.data?.products ?? [];

    const formatPrice = (price) => {
        return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
    };

    const handleOrderPress = (product) => {
        if (!isAuthenticated) {
            Alert.alert('Diqqat', 'Buyurtma berish uchun tizimga kiring', [
                { text: 'Bekor', style: 'cancel' },
                { text: 'Kirish', onPress: () => navigation.navigate('Login') }
            ]);
            return;
        }
        setSelectedProduct(product);
        setOrderForm({
            deliveryAddress: '',
            note: '',
            quantity: 1,
        });
        setOrderModalVisible(true);
    };

    const handleSubmitOrder = async () => {
        if (!orderForm.deliveryAddress.trim()) {
            Alert.alert('Xato', 'Yetkazib berish manzilini kiriting');
            return;
        }

        if (orderForm.quantity < 1) {
            Alert.alert('Xato', "Mahsulot sonini to'g'ri kiriting");
            return;
        }

        try {
            setSubmittingOrder(true);
            
            const orderData = {
                deliveryAddress: orderForm.deliveryAddress,
                note: orderForm.note,
                items: [
                    {
                        productId: selectedProduct.id,
                        quantity: orderForm.quantity,
                    }
                ]
            };

            const response = await createOrder(orderData, token);
            
            if (response.success) {
                Alert.alert('Muvaffaqiyat', 'Buyurtma muvaffaqiyatli berildi!', [
                    { text: 'OK', onPress: () => {
                        setOrderModalVisible(false);
                        setSelectedProduct(null);
                    }}
                ]);
            }
        } catch (error) {
            Alert.alert('Xato', error.response?.data?.message || 'Buyurtma berishda xatolik yuz berdi');
        } finally {
            setSubmittingOrder(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Mebel Do'koni</Text>
                <View style={styles.headerButtons}>
                    {isAuthenticated ? (
                        <>
                            {user?.role === 'admin' && (
                                <TouchableOpacity 
                                    style={styles.adminButton}
                                    onPress={() => navigation.navigate('AdminPanel')}
                                >
                                    <Text style={styles.adminButtonText}>Admin</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity 
                                style={styles.logoutButton}
                                onPress={logout}
                            >
                                <Text style={styles.logoutButtonText}>Chiqish</Text>
                            </TouchableOpacity>
                        </>
                    ) : (
                        <TouchableOpacity 
                            style={styles.loginButton}
                            onPress={() => navigation.navigate('Login')}
                        >
                            <Text style={styles.loginButtonText}>Kirish</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Kategoriyalar</Text>
                    {isCategoriesFetching ? (
                        <ActivityIndicator size="small" color="#2196F3" />
                    ) : categories.length === 0 ? (
                        <Text style={styles.emptyText}>Kategoriyalar mavjud emas</Text>
                    ) : (
                        <View style={styles.categoriesGrid}>
                            {categories.map((category, index) => (
                                <TouchableOpacity
                                    key={category.id}
                                    style={[
                                        styles.categoryCard,
                                        { backgroundColor: categoryColors[index % categoryColors.length] }
                                    ]}
                                    onPress={() => navigation.navigate('CategoryDetails', { categoryId: category.id })}
                                    activeOpacity={0.7}
                                >
                                    {category.image_url ? (
                                        <Image source={{ uri: category.image_url }} style={styles.categoryImage} />
                                    ) : (
                                        <Text style={styles.categoryIcon}>🛋️</Text>
                                    )}
                                    <Text style={styles.categoryName} numberOfLines={2}>
                                        {category.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Barcha e'lonlar</Text>
                    {isProductsFetching ? (
                        <ActivityIndicator size="large" color="#2196F3" style={styles.loader} />
                    ) : products.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>Hozircha mahsulotlar mavjud emas</Text>
                        </View>
                    ) : (
                        <View style={styles.productsGrid}>
                            {products.map((product) => (
                                <TouchableOpacity 
                                    key={product.id} 
                                    style={styles.productCard}
                                    activeOpacity={0.8}
                                >
                                    {product.image_url ? (
                                        <Image
                                            source={{ uri: product.image_url }}
                                            style={styles.productImage}
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <View style={styles.productImagePlaceholder}>
                                            <Text style={styles.placeholderIcon}>🛋️</Text>
                                        </View>
                                    )}
                                    <View style={styles.productInfo}>
                                        <View style={styles.productHeader}>
                                            {product.is_featured === 1 && (
                                                <View style={styles.featuredBadge}>
                                                    <Text style={styles.featuredText}>★ Tavsiya</Text>
                                                </View>
                                            )}
                                            {product.stock > 0 ? (
                                                <View style={styles.stockBadge}>
                                                    <Text style={styles.stockText}>{product.stock} dona</Text>
                                                </View>
                                            ) : (
                                                <View style={styles.outOfStockBadge}>
                                                    <Text style={styles.outOfStockText}>Tugagan</Text>
                                                </View>
                                            )}
                                        </View>
                                        
                                        <Text style={styles.productName} numberOfLines={2}>
                                            {product.name}
                                        </Text>
                                        
                                        <Text style={styles.productCategory}>
                                            📂 {product.category_name}
                                        </Text>
                                        
                                        {product.description && (
                                            <Text style={styles.productDescription} numberOfLines={2}>
                                                {product.description}
                                            </Text>
                                        )}
                                        
                                        <View style={styles.productDetails}>
                                            {product.material && (
                                                <View style={styles.detailRow}>
                                                    <Text style={styles.detailLabel}>🪵 Material:</Text>
                                                    <Text style={styles.detailValue}>{product.material}</Text>
                                                </View>
                                            )}
                                            {product.dimensions && (
                                                <View style={styles.detailRow}>
                                                    <Text style={styles.detailLabel}>📏 O'lcham:</Text>
                                                    <Text style={styles.detailValue}>{product.dimensions}</Text>
                                                </View>
                                            )}
                                        </View>
                                        
                                        <View style={styles.priceContainer}>
                                            <Text style={styles.productPrice}>
                                                {formatPrice(product.price)}
                                            </Text>
                                            <TouchableOpacity 
                                                style={styles.orderButton}
                                                onPress={() => handleOrderPress(product)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={styles.orderButtonText}>Buyurtma</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.bottomPadding} />
            </ScrollView>
            
            {/* Buyurtma berish modali */}
            <Modal
                visible={orderModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setOrderModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            <Text style={styles.modalTitle}>Buyurtma berish</Text>
                            
                            {selectedProduct && (
                                <View style={styles.productPreview}>
                                    {selectedProduct.image_url ? (
                                        <Image
                                            source={{ uri: selectedProduct.image_url }}
                                            style={styles.previewImage}
                                        />
                                    ) : (
                                        <View style={styles.previewImagePlaceholder}>
                                            <Text style={styles.previewIcon}>🛋️</Text>
                                        </View>
                                    )}
                                    <View style={styles.previewInfo}>
                                        <Text style={styles.previewName}>{selectedProduct.name}</Text>
                                        <Text style={styles.previewPrice}>{formatPrice(selectedProduct.price)}</Text>
                                    </View>
                                </View>
                            )}
                            
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Miqdori *</Text>
                                <View style={styles.quantityContainer}>
                                    <TouchableOpacity 
                                        style={styles.quantityButton}
                                        onPress={() => setOrderForm({
                                            ...orderForm,
                                            quantity: Math.max(1, orderForm.quantity - 1)
                                        })}
                                    >
                                        <Text style={styles.quantityButtonText}>-</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.quantityText}>{orderForm.quantity}</Text>
                                    <TouchableOpacity 
                                        style={styles.quantityButton}
                                        onPress={() => setOrderForm({
                                            ...orderForm,
                                            quantity: orderForm.quantity + 1
                                        })}
                                    >
                                        <Text style={styles.quantityButtonText}>+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                            
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Yetkazib berish manzili *</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Manzilni kiriting"
                                    value={orderForm.deliveryAddress}
                                    onChangeText={(text) => setOrderForm({
                                        ...orderForm,
                                        deliveryAddress: text
                                    })}
                                    multiline
                                />
                            </View>
                            
                            <View style={styles.formGroup}>
                                <Text style={styles.formLabel}>Eslatma (ixtiyoriy)</Text>
                                <TextInput
                                    style={styles.textInput}
                                    placeholder="Qo'shimcha ma'lumot"
                                    value={orderForm.note}
                                    onChangeText={(text) => setOrderForm({
                                        ...orderForm,
                                        note: text
                                    })}
                                    multiline
                                />
                            </View>
                            
                            {selectedProduct && (
                                <View style={styles.totalContainer}>
                                    <Text style={styles.totalLabel}>Jami narx:</Text>
                                    <Text style={styles.totalPrice}>
                                        {formatPrice(selectedProduct.price * orderForm.quantity)}
                                    </Text>
                                </View>
                            )}
                            
                            <View style={styles.modalButtons}>
                                <TouchableOpacity 
                                    style={styles.cancelButton}
                                    onPress={() => setOrderModalVisible(false)}
                                >
                                    <Text style={styles.cancelButtonText}>Bekor</Text>
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={styles.submitButton}
                                    onPress={handleSubmitOrder}
                                    disabled={submittingOrder}
                                >
                                    {submittingOrder ? (
                                        <ActivityIndicator size="small" color="#fff" />
                                    ) : (
                                        <Text style={styles.submitButtonText}>Buyurtma berish</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1a1a1a',
    },
    headerButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    adminButton: {
        backgroundColor: '#2196F3',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
    },
    adminButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 13,
    },
    logoutButton: {
        backgroundColor: '#f5f5f5',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
    },
    logoutButtonText: {
        color: '#dc2626',
        fontWeight: '600',
        fontSize: 13,
    },
    loginButton: {
        backgroundColor: '#1a1a1a',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 6,
    },
    loginButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 13,
    },
    container: {
        flex: 1,
    },
    section: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1a1a1a',
        marginBottom: 12,
    },
    categoriesGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    categoryCard: {
        width: CATEGORY_CARD_SIZE,
        height: CATEGORY_CARD_SIZE,
        borderRadius: 12,
        padding: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryIcon: {
        fontSize: 24,
        marginBottom: 4,
    },
    categoryImage: {
        width: 36,
        height: 36,
        borderRadius: 8,
        marginBottom: 4,
    },
    categoryName: {
        fontSize: 11,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
    },
    productsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    productCard: {
        width: PRODUCT_CARD_WIDTH,
        backgroundColor: '#fff',
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2,
        marginBottom: 8,
    },
    productImage: {
        width: '100%',
        height: 140,
        backgroundColor: '#f0f0f0',
    },
    productImagePlaceholder: {
        width: '100%',
        height: 140,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    placeholderIcon: {
        fontSize: 40,
        opacity: 0.5,
    },
    productInfo: {
        padding: 12,
    },
    productHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 6,
        flexWrap: 'wrap',
        gap: 4,
    },
    featuredBadge: {
        backgroundColor: '#FFF3E0',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    featuredText: {
        color: '#FF9800',
        fontSize: 10,
        fontWeight: '600',
    },
    stockBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    stockText: {
        color: '#4CAF50',
        fontSize: 10,
        fontWeight: '600',
    },
    outOfStockBadge: {
        backgroundColor: '#FFEBEE',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    outOfStockText: {
        color: '#F44336',
        fontSize: 10,
        fontWeight: '600',
    },
    productName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1a1a1a',
        marginBottom: 4,
        lineHeight: 18,
    },
    productCategory: {
        fontSize: 11,
        color: '#666',
        marginBottom: 6,
    },
    productDescription: {
        fontSize: 12,
        color: '#777',
        marginBottom: 8,
        lineHeight: 16,
        fontStyle: 'italic',
    },
    productDetails: {
        marginBottom: 10,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 3,
        flexWrap: 'wrap',
    },
    detailLabel: {
        fontSize: 11,
        color: '#666',
        fontWeight: '500',
        marginRight: 4,
    },
    detailValue: {
        fontSize: 11,
        color: '#444',
        flex: 1,
    },
    priceContainer: {
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        paddingTop: 8,
        marginTop: 4,
    },
    productPrice: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#4CAF50',
        textAlign: 'center',
        marginBottom: 8,
    },
    orderButton: {
        backgroundColor: '#2196F3',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 6,
        alignItems: 'center',
    },
    orderButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 13,
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: 20,
        maxHeight: '85%',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#1a1a1a',
        textAlign: 'center',
        marginBottom: 20,
    },
    productPreview: {
        flexDirection: 'row',
        backgroundColor: '#f8f9fa',
        borderRadius: 12,
        padding: 12,
        marginBottom: 20,
    },
    previewImage: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 12,
    },
    previewImagePlaceholder: {
        width: 60,
        height: 60,
        borderRadius: 8,
        backgroundColor: '#e0e0e0',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    previewIcon: {
        fontSize: 24,
    },
    previewInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    previewName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1a1a1a',
        marginBottom: 4,
    },
    previewPrice: {
        fontSize: 14,
        color: '#4CAF50',
        fontWeight: '600',
    },
    formGroup: {
        marginBottom: 16,
    },
    formLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    textInput: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        padding: 12,
        fontSize: 15,
        backgroundColor: '#fafafa',
        textAlignVertical: 'top',
    },
    quantityContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
    },
    quantityButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#e0e0e0',
        alignItems: 'center',
        justifyContent: 'center',
    },
    quantityButtonText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    quantityText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1a1a1a',
        marginHorizontal: 16,
        minWidth: 30,
        textAlign: 'center',
    },
    totalContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#f0f8ff',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    totalPrice: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#4CAF50',
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
    },
    submitButton: {
        flex: 1,
        backgroundColor: '#4CAF50',
        paddingVertical: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    loader: {
        marginTop: 20,
    },
    emptyState: {
        alignItems: 'center',
        padding: 20,
    },
    emptyText: {
        color: '#999',
        fontSize: 14,
    },
    bottomPadding: {
        height: 20,
    },
});

