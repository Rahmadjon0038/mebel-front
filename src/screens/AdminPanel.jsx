import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Switch,
  Image,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../hooks/Auth';
import { 
  fetchCategories, 
  fetchCategoryById,
  createCategory, 
  deleteCategory,
  createProduct,
  fetchOrders,
  fetchAllOrders,
  fetchOrderById,
  createOrder,
} from '../utils/catalog';

const { width } = Dimensions.get('window');
const CATEGORY_CARD_SIZE = (width - 48) / 4;

const categoryColors = [
  '#FFE4E1', '#E0F7FA', '#FFF3E0', '#E8F5E9',
  '#FCE4EC', '#E3F2FD', '#FFF8E1', '#F3E5F5',
];

// Nomdan slug avtomatik yaratish
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

export default function AdminPanel({ navigation }) {
  const { token, logout, user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [productModalVisible, setProductModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryProducts, setCategoryProducts] = useState([]);
  
  // Buyurtmalar uchun state
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('orders'); // Test uchun buyurtmalar tabini default qilamiz
  
  const [newCategory, setNewCategory] = useState({
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
  });

  const [newProduct, setNewProduct] = useState({
    name: '',
    slug: '',
    description: '',
    price: '',
    stock: '',
    imageUrl: '',
    isFeatured: false,
    material: '',
    dimensions: '',
  });

  const [selectedImage, setSelectedImage] = useState(null);

  useEffect(() => {
    if (activeTab === 'categories') {
      loadCategories();
    } else if (activeTab === 'orders') {
      loadOrders();
    }
  }, [activeTab]);

  // Component mount bo'lganda categories yuklab olish
  useEffect(() => {
    loadCategories();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      console.log('Loading orders with token:', !!token); // Debug
      
      const response = await fetchAllOrders(token);
      console.log('Orders response:', response); // Debug uchun
      
      if (response && response.success && response.data?.orders) {
        console.log('Orders loaded successfully:', response.data.orders.length);
        setOrders(response.data.orders);
      } else {
        console.warn('Orders data structure unexpected:', response);
        // Test ma'lumotlari
        setOrders([
          {
            id: 1,
            status: 'pending',
            total_amount: 24000,
            delivery_address: 'Test manzil',
            note: 'Test eslatma',
            created_at: new Date().toISOString(),
            user: {
              name: 'Test User',
              username: 'test_user',
              phone: '+998901234567',
              email: 'test@example.com'
            },
            items: [
              {
                id: 1,
                product_id: 1,
                product_name: 'Test mahsulot',
                quantity: 1,
                unit_price: 24000,
                line_total: 24000
              }
            ]
          }
        ]);
      }
    } catch (error) {
      console.error('Load orders error:', error);
      Alert.alert('Xato', `Buyurtmalarni yuklashda xatolik: ${error.message}`);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const loadOrderDetails = async (orderId) => {
    try {
      setLoading(true);
      const response = await fetchOrderById(orderId, token);
      if (response.success && response.data?.order) {
        setSelectedOrder(response.data.order);
        setOrderModalVisible(true);
      }
    } catch (error) {
      Alert.alert('Xato', "Buyurtma ma'lumotlarini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      setLoading(true);
      const response = await fetchCategories();
      if (response.success && response.data?.categories) {
        setCategories(response.data.categories);
      }
    } catch (error) {
      Alert.alert('Xato', 'Kategoriyalarni yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  const loadCategoryDetails = async (categoryId) => {
    try {
      setLoading(true);
      const response = await fetchCategoryById(categoryId);
      if (response.success && response.data?.category) {
        setSelectedCategory(response.data.category);
        setCategoryProducts(response.data.category.products || []);
      }
    } catch (error) {
      Alert.alert('Xato', "Kategoriya ma'lumotlarini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setCategoryProducts([]);
    loadCategories();
  };

  const handleCreateCategory = async () => {
    if (!newCategory.name) {
      Alert.alert('Xato', "Iltimos, nom kiriting");
      return;
    }
    try {
      setLoading(true);
      
      const categoryData = {
        name: newCategory.name,
        slug: generateSlug(newCategory.name),
        description: newCategory.description,
        image_url: newCategory.imageUrl || null,
      };
      const response = await createCategory(categoryData, token);
      if (response.success) {
        Alert.alert('Muvaffaqiyat', 'Kategoriya yaratildi');
        setCategoryModalVisible(false);
        setNewCategory({ name: '', slug: '', description: '', imageUrl: '' });
        setSelectedCategoryImage(null);
        loadCategories();
      }
    } catch (error) {
      Alert.alert('Xato', error.response?.data?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Ruxsat kerak', 'Galereyaga kirish uchun ruxsat bering');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
      setNewProduct({ ...newProduct, imageUrl: result.assets[0].uri });
    }
  };

  const handleCreateProduct = async () => {
    if (!newProduct.name || !newProduct.price) {
      Alert.alert('Xato', "Nom va narx majburiy");
      return;
    }
    try {
      setLoading(true);
      const productData = {
        name: newProduct.name,
        slug: generateSlug(newProduct.name),
        description: newProduct.description,
        price: parseFloat(newProduct.price) || 0,
        stock: parseInt(newProduct.stock) || 0,
        imageUrl: newProduct.imageUrl,
        isFeatured: newProduct.isFeatured,
        material: newProduct.material,
        dimensions: newProduct.dimensions,
      };
      const response = await createProduct(selectedCategory.id, productData, token);
      if (response.success) {
        Alert.alert('Muvaffaqiyat', 'Mahsulot yaratildi');
        setProductModalVisible(false);
        resetProductForm();
        loadCategoryDetails(selectedCategory.id);
      }
    } catch (error) {
      Alert.alert('Xato', error.response?.data?.message || 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const resetProductForm = () => {
    setNewProduct({
      name: '', slug: '', description: '', price: '', stock: '',
      imageUrl: '', isFeatured: false, material: '', dimensions: '',
    });
    setSelectedImage(null);
  };

  const handleDeleteCategory = (categoryId, categoryName) => {
    Alert.alert('Tasdiqlash', `"${categoryName}" ni o'chirmoqchimisiz?`, [
      { text: 'Bekor', style: 'cancel' },
      {
        text: "O'chirish", style: 'destructive',
        onPress: async () => {
          try {
            setLoading(true);
            await deleteCategory(categoryId, token);
            Alert.alert('Muvaffaqiyat', "Kategoriya o'chirildi");
            loadCategories();
          } catch (error) {
            Alert.alert('Xato', "O'chirishda xatolik");
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('uz-UZ').format(price) + " so'm";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('uz-UZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#FF9800';
      case 'confirmed': return '#2196F3';
      case 'shipped': return '#9C27B0';
      case 'delivered': return '#4CAF50';
      case 'cancelled': return '#F44336';
      default: return '#757575';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Kutilmoqda';
      case 'confirmed': return 'Tasdiqlangan';
      case 'shipped': return 'Yuborilgan';
      case 'delivered': return 'Yetkazilgan';
      case 'cancelled': return 'Bekor qilingan';
      default: return status;
    }
  };

  if (!token || !user || user.role !== 'admin') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>Sizda admin huquqi yo'q</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.primaryBtnText}>Bosh sahifaga qaytish</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Kategoriya ichidagi mahsulotlar
  if (selectedCategory) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackToCategories} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Orqaga</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{selectedCategory.name}</Text>
          <View style={{ width: 70 }} />
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={() => setProductModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Mahsulot qo'shish</Text>
        </TouchableOpacity>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 40 }} />
          ) : categoryProducts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Mahsulotlar yo'q</Text>
            </View>
          ) : (
            <View style={styles.productsGrid}>
              {categoryProducts.map((product) => (
                <View key={product.id} style={styles.productCard}>
                  {product.image_url ? (
                    <Image source={{ uri: product.image_url }} style={styles.productImg} />
                  ) : (
                    <View style={styles.productImgPlaceholder}>
                      <Text style={{ fontSize: 30 }}>🛋️</Text>
                    </View>
                  )}
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
                    <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Mahsulot qo'shish modali */}
        <Modal visible={productModalVisible} animationType="slide" transparent>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <View style={styles.modalBox}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.modalTitle}>Yangi mahsulot</Text>
                
                <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                  {selectedImage ? (
                    <Image source={{ uri: selectedImage }} style={styles.pickedImage} />
                  ) : (
                    <View style={styles.imagePickerPlaceholder}>
                      <Text style={{ fontSize: 24 }}>📷</Text>
                      <Text style={styles.imagePickerText}>Rasm tanlash</Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TextInput
                  style={styles.input}
                  placeholder="Nomi *"
                  value={newProduct.name}
                  onChangeText={(t) => setNewProduct({ ...newProduct, name: t })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Narxi *"
                  value={newProduct.price}
                  onChangeText={(t) => setNewProduct({ ...newProduct, price: t })}
                  keyboardType="numeric"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Ombordagi soni"
                  value={newProduct.stock}
                  onChangeText={(t) => setNewProduct({ ...newProduct, stock: t })}
                  keyboardType="numeric"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Material"
                  value={newProduct.material}
                  onChangeText={(t) => setNewProduct({ ...newProduct, material: t })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="O'lchamlari"
                  value={newProduct.dimensions}
                  onChangeText={(t) => setNewProduct({ ...newProduct, dimensions: t })}
                />
                <TextInput
                  style={[styles.input, { height: 60 }]}
                  placeholder="Tavsif"
                  value={newProduct.description}
                  onChangeText={(t) => setNewProduct({ ...newProduct, description: t })}
                  multiline
                />

                <View style={styles.switchRow}>
                  <Text>Tavsiya etilgan</Text>
                  <Switch
                    value={newProduct.isFeatured}
                    onValueChange={(v) => setNewProduct({ ...newProduct, isFeatured: v })}
                  />
                </View>

                <View style={styles.modalBtns}>
                  <TouchableOpacity 
                    style={[styles.modalBtn, styles.cancelBtn]} 
                    onPress={() => { setProductModalVisible(false); resetProductForm(); }}
                  >
                    <Text style={styles.cancelBtnText}>Bekor</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.modalBtn, styles.submitBtn]} 
                    onPress={handleCreateProduct}
                    disabled={loading}
                  >
                    {loading ? <ActivityIndicator color="#fff" size="small" /> : 
                      <Text style={styles.submitBtnText}>Saqlash</Text>}
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    );
  }

  // Kategoriyalar ro'yxati va buyurtmalar ro'yxati
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Bosh sahifa</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <TouchableOpacity onPress={() => { logout(); navigation.replace('Login'); }}>
          <Text style={styles.logoutText}>Chiqish</Text>
        </TouchableOpacity>
      </View>

      {/* Tab buttons */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'categories' && styles.activeTab]}
          onPress={() => setActiveTab('categories')}
        >
          <Text style={[styles.tabText, activeTab === 'categories' && styles.activeTabText]}>
            Kategoriyalar
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabButton, activeTab === 'orders' && styles.activeTab]}
          onPress={() => setActiveTab('orders')}
        >
          <Text style={[styles.tabText, activeTab === 'orders' && styles.activeTabText]}>
            Buyurtmalar
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'categories' ? (
        // Kategoriyalar bo'limi
        <>
          <TouchableOpacity style={styles.addBtn} onPress={() => setCategoryModalVisible(true)}>
            <Text style={styles.addBtnText}>+ Kategoriya qo'shish</Text>
          </TouchableOpacity>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Kategoriyalar</Text>
            {loading ? (
              <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 40 }} />
            ) : categories.length === 0 ? (
              <Text style={styles.emptyText}>Kategoriyalar yo'q</Text>
            ) : (
              <View style={styles.categoriesGrid}>
                {categories.map((category, index) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.categoryCard, { backgroundColor: categoryColors[index % categoryColors.length] }]}
                    onPress={() => loadCategoryDetails(category.id)}
                    onLongPress={() => handleDeleteCategory(category.id, category.name)}
                  >
                    {category.image_url ? (
                      <Image source={{ uri: category.image_url }} style={styles.categoryCardImage} />
                    ) : (
                      <Text style={styles.categoryIcon}>🛋️</Text>
                    )}
                    <Text style={styles.categoryName} numberOfLines={2}>{category.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            <Text style={styles.hintText}>* Kategoriyani o'chirish uchun bosib turing</Text>
          </ScrollView>
        </>
      ) : (
        // Buyurtmalar bo'limi
        <>
          <View style={styles.ordersHeader}>
            <Text style={styles.sectionTitle}>Barcha buyurtmalar ({orders.length})</Text>
            <TouchableOpacity onPress={loadOrders} style={styles.refreshButton} disabled={loading}>
              <Text style={styles.refreshButtonText}>
                {loading ? '⏳ Yuklanmoqda...' : '🔄 Yangilash'}
              </Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {loading ? (
              <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 40 }} />
            ) : orders.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>Buyurtmalar mavjud emas</Text>
                <Text style={styles.debugText}>Debug: Orders array length = {orders.length}</Text>
                <Text style={styles.debugText}>Token exists: {!!token ? 'Yes' : 'No'}</Text>
              </View>
            ) : (
              <View style={styles.ordersList}>
                {orders.map((order, index) => {
                  console.log('Rendering order:', order.id, order); // Debug
                  return (
                    <TouchableOpacity
                      key={order.id || index}
                      style={styles.orderCard}
                      onPress={() => loadOrderDetails(order.id)}
                      activeOpacity={0.7}
                    >
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderNumber}>Buyurtma #{order.id}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                      <Text style={styles.statusText}>{getStatusText(order.status)}</Text>
                    </View>
                  </View>
                  
                  {/* Mijoz ma'lumotlari */}
                  {order.user && (
                    <View style={styles.userInfo}>
                      <Text style={styles.userName}>👤 {order.user.name}</Text>
                      <Text style={styles.userContact}>📞 {order.user.phone}</Text>
                      {order.user.email && (
                        <Text style={styles.userContact}>✉️ {order.user.email}</Text>
                      )}
                    </View>
                  )}
                  
                  <Text style={styles.orderDate}>📅 {formatDate(order.created_at)}</Text>
                  
                  <View style={styles.orderDetails}>
                    <Text style={styles.orderAmount}>💰 {formatPrice(order.total_amount)}</Text>
                    <Text style={styles.orderItems}>📦 {order.items?.length || 0} ta mahsulot</Text>
                  </View>
                  
                  {order.delivery_address && (
                    <Text style={styles.orderAddress} numberOfLines={2}>
                      📍 {order.delivery_address}
                    </Text>
                  )}
                  
                  {order.note && (
                    <Text style={styles.orderNote} numberOfLines={1}>
                      💬 {order.note}
                    </Text>
                  )}
                  
                  {/* Buyurtmadagi mahsulotlar preview */}
                  {order.items && order.items.length > 0 && (
                    <View style={styles.orderItemsPreview}>
                      {order.items.slice(0, 2).map((item, index) => (
                        <View key={item.id || index} style={styles.orderItemPreview}>
                          {item.image_url && (
                            <Image 
                              source={{ uri: item.image_url }} 
                              style={styles.orderItemPreviewImage}
                            />
                          )}
                          <View style={styles.orderItemPreviewInfo}>
                            <Text style={styles.orderItemPreviewName} numberOfLines={1}>
                              {item.product_name}
                            </Text>
                            <Text style={styles.orderItemPreviewQuantity}>
                              {item.quantity} x {formatPrice(item.unit_price)}
                            </Text>
                          </View>
                        </View>
                      ))}
                      {order.items.length > 2 && (
                        <Text style={styles.moreItemsText}>
                          +{order.items.length - 2} ta yana...
                        </Text>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            </View>
          )}
          </ScrollView>
        </>
      )}

      {/* Kategoriya qo'shish modali */}
      <Modal visible={categoryModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Yangi kategoriya</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Nomi *"
              value={newCategory.name}
              onChangeText={(t) => setNewCategory({ ...newCategory, name: t })}
            />
            <TextInput
              style={styles.input}
              placeholder="Rasm URL (ixtiyoriy)"
              value={newCategory.imageUrl}
              onChangeText={(t) => setNewCategory({ ...newCategory, imageUrl: t })}
              autoCapitalize="none"
              keyboardType="url"
            />
            <TextInput
              style={[styles.input, { height: 60 }]}
              placeholder="Tavsif"
              value={newCategory.description}
              onChangeText={(t) => setNewCategory({ ...newCategory, description: t })}
              multiline
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.cancelBtn]} 
                onPress={() => { setCategoryModalVisible(false); setNewCategory({ name: '', slug: '', description: '', imageUrl: '' }); }}
              >
                <Text style={styles.cancelBtnText}>Bekor</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.submitBtn]} 
                onPress={handleCreateCategory}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#fff" size="small" /> : 
                  <Text style={styles.submitBtnText}>Saqlash</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      
      {/* Buyurtma tafsilotlari modali */}
      <Modal visible={orderModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedOrder && (
                <>
                  <View style={styles.orderModalHeader}>
                    <Text style={styles.modalTitle}>Buyurtma #{selectedOrder.id}</Text>
                    <TouchableOpacity onPress={() => setOrderModalVisible(false)}>
                      <Text style={styles.closeButton}>✕</Text>
                    </TouchableOpacity>
                  </View>
                  
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedOrder.status), alignSelf: 'flex-start', marginBottom: 16 }]}>
                    <Text style={styles.statusText}>{getStatusText(selectedOrder.status)}</Text>
                  </View>
                  
                  {/* Mijoz ma'lumotlari */}
                  {selectedOrder.user && (
                    <View style={styles.orderDetailSection}>
                      <Text style={styles.sectionLabel}>👤 Mijoz ma'lumotlari</Text>
                      <Text style={styles.sectionValue}>Ismi: {selectedOrder.user.name}</Text>
                      <Text style={styles.sectionValue}>Telefon: {selectedOrder.user.phone}</Text>
                      {selectedOrder.user.email && (
                        <Text style={styles.sectionValue}>Email: {selectedOrder.user.email}</Text>
                      )}
                      {selectedOrder.user.address && (
                        <Text style={styles.sectionValue}>Manzil: {selectedOrder.user.address}</Text>
                      )}
                    </View>
                  )}
                  
                  <View style={styles.orderDetailSection}>
                    <Text style={styles.sectionLabel}>📅 Buyurtma vaqti</Text>
                    <Text style={styles.sectionValue}>{formatDate(selectedOrder.created_at)}</Text>
                  </View>
                  
                  <View style={styles.orderDetailSection}>
                    <Text style={styles.sectionLabel}>💰 Umumiy narx</Text>
                    <Text style={[styles.sectionValue, styles.priceText]}>{formatPrice(selectedOrder.total_amount)}</Text>
                  </View>
                  
                  {selectedOrder.delivery_address && (
                    <View style={styles.orderDetailSection}>
                      <Text style={styles.sectionLabel}>📍 Yetkazib berish manzili</Text>
                      <Text style={styles.sectionValue}>{selectedOrder.delivery_address}</Text>
                    </View>
                  )}
                  
                  {selectedOrder.note && (
                    <View style={styles.orderDetailSection}>
                      <Text style={styles.sectionLabel}>📝 Eslatma</Text>
                      <Text style={styles.sectionValue}>{selectedOrder.note}</Text>
                    </View>
                  )}
                  
                  <View style={styles.orderDetailSection}>
                    <Text style={styles.sectionLabel}>📦 Buyurtma mahsulotlari</Text>
                    {selectedOrder.items && selectedOrder.items.map((item, index) => (
                      <View key={index} style={styles.orderItem}>
                        {item.image_url && (
                          <Image source={{ uri: item.image_url }} style={styles.orderItemImage} />
                        )}
                        <View style={styles.orderItemInfo}>
                          <Text style={styles.orderItemName}>{item.product_name}</Text>
                          <Text style={styles.orderItemDetails}>
                            Soni: {item.quantity} x {formatPrice(item.unit_price)}
                          </Text>
                          <Text style={styles.orderItemTotal}>
                            Jami: {formatPrice(item.line_total)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  backBtn: {
    paddingVertical: 4,
  },
  backBtnText: {
    color: '#2196F3',
    fontWeight: '600',
  },
  logoutText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  addBtn: {
    backgroundColor: '#4CAF50',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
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
  categoryName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  hintText: {
    fontSize: 11,
    color: '#999',
    marginTop: 16,
    textAlign: 'center',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: (width - 48) / 2,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  productImg: {
    width: '100%',
    height: 100,
    backgroundColor: '#f0f0f0',
  },
  productImgPlaceholder: {
    width: '100%',
    height: 100,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    padding: 10,
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  productPrice: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    color: '#999',
    fontSize: 14,
  },
  debugText: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 15,
    backgroundColor: '#fafafa',
  },
  imagePicker: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  imagePickerPlaceholder: {
    height: 100,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  imagePickerText: {
    color: '#666',
    marginTop: 4,
    fontSize: 13,
  },
  imagePickerIcon: {
    fontSize: 28,
  },
  categoryPreviewImage: {
    width: '100%',
    height: 100,
    borderRadius: 12,
  },
  categoryCardImage: {
    width: 36,
    height: 36,
    borderRadius: 8,
    marginBottom: 4,
  },
  pickedImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 4,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: '#f0f0f0',
  },
  cancelBtnText: {
    color: '#666',
    fontWeight: '600',
  },
  submitBtn: {
    backgroundColor: '#2196F3',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
  // Tab styles
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  activeTab: {
    backgroundColor: '#fff',
    borderBottomWidth: 2,
    borderBottomColor: '#2196F3',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: '600',
  },
  // Orders header
  ordersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  refreshButton: {
    backgroundColor: '#f0f8ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  refreshButtonText: {
    color: '#2196F3',
    fontWeight: '600',
    fontSize: 12,
  },
  // Orders styles
  ordersList: {
    gap: 12,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  orderDate: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  // User info styles
  userInfo: {
    backgroundColor: '#f0f8ff',
    padding: 8,
    borderRadius: 6,
    marginBottom: 8,
  },
  userName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2196F3',
    marginBottom: 2,
  },
  userContact: {
    fontSize: 11,
    color: '#666',
    marginBottom: 1,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4CAF50',
  },
  orderItems: {
    fontSize: 13,
    color: '#666',
  },
  orderAddress: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
    marginTop: 4,
  },
  orderNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 4,
    backgroundColor: '#f8f9fa',
    padding: 6,
    borderRadius: 4,
  },
  orderItemsPreview: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  orderItemPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    backgroundColor: '#f8f9fa',
    padding: 8,
    borderRadius: 6,
  },
  orderItemPreviewImage: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 10,
  },
  orderItemPreviewInfo: {
    flex: 1,
  },
  orderItemPreviewName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  orderItemPreviewQuantity: {
    fontSize: 11,
    color: '#666',
  },
  moreItemsText: {
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 4,
  },
  // Order detail modal
  orderModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeButton: {
    fontSize: 18,
    color: '#666',
    fontWeight: 'bold',
  },
  orderDetailSection: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  sectionValue: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  priceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  orderItem: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  orderItemImage: {
    width: 50,
    height: 50,
    borderRadius: 6,
    marginRight: 12,
  },
  orderItemInfo: {
    flex: 1,
  },
  orderItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  orderItemDetails: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  orderItemTotal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4CAF50',
  },
});
